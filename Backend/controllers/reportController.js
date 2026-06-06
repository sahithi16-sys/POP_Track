import mongoose from 'mongoose';
import ejs from 'ejs';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import dayjs from 'dayjs';
import Lecture from '../models/Lecture.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { generatePDF } from '../utils/pdfGenerator.js';
import { ERROR_CODES, ROLES, LECTURE_STATUS, PAYMENT_STATUS } from '../constants/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const POP_SUMMARY_TEMPLATE = path.join(__dirname, '..', 'templates', 'popSummary.ejs');
const ACTIVITIES_TEMPLATE = path.join(__dirname, '..', 'templates', 'activitiesReport.ejs');
const HONORARIUM_TEMPLATE = path.join(__dirname, '..', 'templates', 'honorarium.ejs');
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'logo.png');
const FIXED_DEAN_NAME = 'Dean Name';
const FIXED_PRINCIPAL_NAME = 'Principal Name';
const DEFAULT_AMOUNT_PER_SESSION = 10000;
const MAX_HONORARIUM_PER_MONTH = 40000;

function parseDateOnly(value, boundary) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const suffix = boundary === 'end' ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const parsed = new Date(`${value}${suffix}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(value);
}

function formatFullDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(value);
}

function formatMonthYear(month, year) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Number(year), Number(month) - 1, 1));
}

function formatCurrencyINR(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatNumberIN(value) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function textOrDash(value) {
  return value == null || String(value).trim() === '' ? '-' : String(value).trim();
}

function titleCase(value) {
  return value
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function numberBelowThousandToWords(number) {
  const ones = [
    '',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
  ];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  if (number < 20) return ones[number];
  if (number < 100) {
    return [tens[Math.floor(number / 10)], ones[number % 10]].filter(Boolean).join(' ');
  }

  return [ones[Math.floor(number / 100)], 'hundred', numberBelowThousandToWords(number % 100)]
    .filter(Boolean)
    .join(' ');
}

function amountToWords(value) {
  const amount = Math.round(Number(value || 0));
  if (amount === 0) return 'Zero';

  const units = [
    { value: 10000000, label: 'crore' },
    { value: 100000, label: 'lakh' },
    { value: 1000, label: 'thousand' },
    { value: 1, label: '' },
  ];

  let remaining = amount;
  const parts = [];
  for (const unit of units) {
    const count = Math.floor(remaining / unit.value);
    if (!count) continue;
    parts.push([numberBelowThousandToWords(count), unit.label].filter(Boolean).join(' '));
    remaining %= unit.value;
  }

  return titleCase(parts.join(' '));
}

function buildPopSummaryTitle(req, fromDate, toDate) {
  const popId = String(req.user.popId || req.user.employeeId || req.user.userId || 'POP').trim().replace(/\s+/g, '_');
  return `${popId}_${dayjs(fromDate).format('DDMMYY')}_${dayjs(toDate).format('DDMMYY')}`;
}

function buildPopSummaryFilename(req, fromDate, toDate) {
  return `${buildPopSummaryTitle(req, fromDate, toDate)}.pdf`;
}

function buildCoordinatorReportFilename(pop, month, year, reportType) {
  const popCode = String(pop.popId || pop.employeeId || pop._id || 'POP').trim().replace(/\s+/g, '_');
  return `${popCode}_${String(month).padStart(2, '0')}${year}_${reportType}.pdf`;
}

function buildGeneratedAt() {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

function getMonthBounds(month, year) {
  const m = Number(month);
  const y = Number(year);
  return {
    start: new Date(y, m - 1, 1, 0, 0, 0, 0),
    end: new Date(y, m, 0, 23, 59, 59, 999),
  };
}

async function findPopByReportId(popId) {
  const filter = mongoose.Types.ObjectId.isValid(popId)
    ? { $or: [{ _id: new mongoose.Types.ObjectId(popId) }, { popId }] }
    : { popId };

  const pop = await User.findOne({ ...filter, role: ROLES.POP }).lean();
  if (!pop) {
    throw new AppError('POP not found', 404, ERROR_CODES.NOT_FOUND);
  }
  return pop;
}

async function getDepartmentMeta(departmentName) {
  if (!departmentName) return { departmentName: '', branchCode: '', hodName: 'HOD Name' };

  const department = await Department.findOne({
    $or: [{ name: departmentName }, { code: departmentName }],
  })
    .populate('hodId', 'name')
    .lean();

  return {
    departmentName: department?.name || departmentName,
    branchCode: department?.code || departmentName,
    hodName: department?.hodId?.name || 'HOD Name',
  };
}

async function buildLogoSrc() {
  const logoBase64 = await fs.readFile(LOGO_PATH, 'base64');
  return `data:image/png;base64,${logoBase64}`;
}

async function getCompletedLecturesForMonth(popId, month, year) {
  const { start, end } = getMonthBounds(month, year);
  const lectures = await Lecture.find({
    popId,
    lectureDate: { $gte: start, $lte: end },
    status: LECTURE_STATUS.COMPLETED,
  })
    .sort({ lectureDate: 1, createdAt: 1 })
    .lean();

  return { lectures, start, end };
}

function sendPdf(res, filename, pdfBuffer) {
  res.status(200);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.end(pdfBuffer);
}

export const monthlyReport = asyncHandler(async (req, res) => {
  const { month, year, department } = req.query;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const lecFilter = {
    lectureDate: { $gte: start, $lte: end },
  };
  if (department) lecFilter.department = department;
  if (req.user.role === ROLES.HOD && req.user.department) {
    lecFilter.department = req.user.department;
  }

  const lectures = await Lecture.find(lecFilter).lean();
  const lecIds = lectures.map((l) => l._id);
  const payments = await Payment.find({ lectureId: { $in: lecIds } }).lean();

  let totalAmount = 0;
  let completedPayments = 0;
  let pendingPayments = 0;
  for (const p of payments) {
    totalAmount += p.amount;
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) completedPayments += p.amount;
    else if (p.paymentStatus !== PAYMENT_STATUS.CANCELLED) pendingPayments += p.amount;
  }

  const deptMap = {};
  for (const l of lectures) {
    if (!deptMap[l.department]) deptMap[l.department] = { lectureCount: 0, totalAmount: 0 };
    deptMap[l.department].lectureCount += 1;
    deptMap[l.department].totalAmount += l.amountPerSession || 0;
  }

  const format = req.query.format || 'json';
  const data = {
    period: `${start.toLocaleString('default', { month: 'long' })} ${year}`,
    summary: {
      totalLectures: lectures.length,
      totalAmount,
      completedPayments,
      pendingPayments,
    },
    departmentWise: Object.entries(deptMap).map(([department, v]) => ({
      department,
      ...v,
    })),
    popWise: [],
    lectures: lectures.map((l) => ({
      date: l.lectureDate,
      lectureName: l.lectureName,
      popName: l.popName,
      department: l.department,
      attendees: l.attendeesCount,
      amount: l.amountPerSession,
      paymentStatus: payments.find((p) => p.lectureId.equals(l._id))?.paymentStatus,
    })),
  };

  if (format !== 'json') {
    data._note = 'CSV/PDF export not implemented; returning JSON structure';
  }

  return success(res, data, undefined, 200);
});

export const popPerformance = asyncHandler(async (req, res) => {
  const { popId, fromDate, toDate, department } = req.query;
  const filter = { role: ROLES.POP };
  if (popId) filter._id = new mongoose.Types.ObjectId(popId);
  if (department) filter.department = department;
  if (req.user.role === ROLES.HOD && req.user.department) {
    filter.department = req.user.department;
  }

  const pops = await User.find(filter).lean();
  const out = [];

  for (const pop of pops) {
    const lecFilter = { popId: pop._id };
    if (fromDate || toDate) {
      lecFilter.lectureDate = {};
      if (fromDate) lecFilter.lectureDate.$gte = new Date(fromDate);
      if (toDate) lecFilter.lectureDate.$lte = new Date(toDate);
    }
    const lectures = await Lecture.find(lecFilter).lean();
    const payments = await Payment.find({
      popId: pop._id,
    }).lean();

    const completed = lectures.filter((l) => l.status === LECTURE_STATUS.COMPLETED);
    let totalEarned = 0;
    for (const p of payments) totalEarned += p.amount;

    out.push({
      popId: pop._id,
      popName: pop.name,
      department: pop.department,
      totalLectures: lectures.length,
      completedLectures: completed.length,
      cancelledLectures: lectures.filter((l) => l.status === LECTURE_STATUS.CANCELLED).length,
      upcomingLectures: lectures.filter((l) => l.status === LECTURE_STATUS.UPCOMING).length,
      totalEarned,
      avgAttendeesPerLecture:
        completed.length &&
        completed.reduce((s, l) => s + (l.attendeesCount || 0), 0) / completed.length,
      lectureDetails: [],
    });
  }

  return success(res, out, undefined, 200);
});

export const paymentReport = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.paymentStatus) match.paymentStatus = req.query.paymentStatus;

  let payments = await Payment.find(match).lean();
  const lecIds = [...new Set(payments.map((p) => p.lectureId.toString()))];
  let lectures = await Lecture.find({ _id: { $in: lecIds } }).lean();
  if (req.query.fromDate || req.query.toDate) {
    lectures = lectures.filter((l) => {
      const d = new Date(l.lectureDate);
      if (req.query.fromDate && d < new Date(req.query.fromDate)) return false;
      if (req.query.toDate && d > new Date(req.query.toDate)) return false;
      return true;
    });
  }
  if (req.query.department) {
    lectures = lectures.filter((l) => l.department === req.query.department);
  }
  const allowedLec = new Set(lectures.map((l) => l._id.toString()));
  payments = payments.filter((p) => allowedLec.has(p.lectureId.toString()));

  if (req.user.role === ROLES.HOD && req.user.department) {
    lectures = lectures.filter((l) => l.department === req.user.department);
    const ids = new Set(lectures.map((l) => l._id.toString()));
    payments = payments.filter((p) => ids.has(p.lectureId.toString()));
  }

  let totalPayments = 0;
  let completedPayments = 0;
  let pendingPayments = 0;
  for (const p of payments) {
    totalPayments += p.amount;
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) completedPayments += p.amount;
    else if (p.paymentStatus !== PAYMENT_STATUS.CANCELLED) pendingPayments += p.amount;
  }

  const lecMap = Object.fromEntries(lectures.map((l) => [l._id.toString(), l]));

  return success(
    res,
    {
      summary: {
        totalPayments,
        completedPayments,
        pendingPayments,
      },
      payments: payments.map((p) => {
        const l = lecMap[p.lectureId.toString()];
        return {
          date: l?.lectureDate,
          lectureName: l?.lectureName,
          popName: p.popName,
          department: l?.department,
          amount: p.amount,
          paymentStatus: p.paymentStatus,
          paidDate: p.paidByCoordinatorAt,
          receivedDate: p.receivedByPOPAt,
        };
      }),
    },
    undefined,
    200
  );
});

export const activitiesReport = asyncHandler(async (req, res) => {
  const { popId, month, year } = req.query;
  const pop = await findPopByReportId(popId);
  const { departmentName, hodName } = await getDepartmentMeta(pop.department);
  const { lectures } = await getCompletedLecturesForMonth(pop._id, month, year);
  const monthYear = formatMonthYear(month, year);

  const records = lectures.map((lecture, index) => ({
    serialNo: index + 1,
    dateOfAttendance: lecture.lectureDate ? formatDate(lecture.lectureDate) : '-',
    task: textOrDash(lecture.conceptsExplained || lecture.lectureName),
  }));

  const html = await ejs.renderFile(ACTIVITIES_TEMPLATE, {
    popName: textOrDash(pop.name),
    department: textOrDash(departmentName || pop.department),
    hodName,
    monthYear,
    records,
    deanName: FIXED_DEAN_NAME,
    principalName: FIXED_PRINCIPAL_NAME,
    generatedAt: buildGeneratedAt(),
  });

  const pdfBuffer = await generatePDF(html);
  const filename = buildCoordinatorReportFilename(pop, month, year, 'Activities');
  return sendPdf(res, filename, pdfBuffer);
});

export const honorariumReport = asyncHandler(async (req, res) => {
  const { popId, month, year } = req.query;
  const pop = await findPopByReportId(popId);
  const { departmentName, branchCode } = await getDepartmentMeta(pop.department);
  const { lectures, end } = await getCompletedLecturesForMonth(pop._id, month, year);
  const monthYear = formatMonthYear(month, year);
  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(
    new Date(Number(year), Number(month) - 1, 1)
  );
  const totalSessions = lectures.length;
  const totalAmount = Math.min(totalSessions * DEFAULT_AMOUNT_PER_SESSION, MAX_HONORARIUM_PER_MONTH);
  const logoSrc = await buildLogoSrc();

  const html = await ejs.renderFile(HONORARIUM_TEMPLATE, {
    logoSrc,
    popName: textOrDash(pop.name),
    popCode: textOrDash(pop.popId || pop.employeeId || pop._id),
    department: textOrDash(departmentName || pop.department),
    branchCode: textOrDash(branchCode || pop.department),
    joiningDate: pop.createdAt ? formatFullDate(pop.createdAt) : '-',
    monthName,
    year,
    monthYear,
    monthEndDate: formatFullDate(end),
    totalSessions,
    totalAmount,
    totalAmountLabel: formatNumberIN(totalAmount),
    totalAmountWords: amountToWords(totalAmount),
    noLectures: totalSessions === 0,
  });

  const pdfBuffer = await generatePDF(html);
  const filename = buildCoordinatorReportFilename(pop, month, year, 'Honorarium');
  return sendPdf(res, filename, pdfBuffer);
});

export const popSummarySheet = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const fromDate = parseDateOnly(from, 'start');
  const toDate = parseDateOnly(to, 'end');

  if (!fromDate || !toDate) {
    throw new AppError(
      'Both from and to dates are required in YYYY-MM-DD format',
      400,
      ERROR_CODES.BAD_REQUEST
    );
  }

  if (fromDate > toDate) {
    throw new AppError('from date must be before or equal to to date', 400, ERROR_CODES.BAD_REQUEST);
  }

  const lectures = await Lecture.find({
    popId: new mongoose.Types.ObjectId(req.user.userId),
    lectureDate: { $gte: fromDate, $lte: toDate },
    isDraft: { $ne: true },
    isCompletedByPOP: true,
  })
    .sort({ lectureDate: 1, createdAt: 1 })
    .lean();

  const records = lectures.map((lecture, index) => ({
    serialNo: index + 1,
    popName: textOrDash(lecture.popName || req.user.name),
    subject: textOrDash(lecture.subject || lecture.lectureName),
    subjectCode: textOrDash(lecture.subjectCode),
    topic: textOrDash(lecture.conceptsExplained || lecture.lectureName),
    teachingHours: Number(lecture.teachingHours || lecture.durationHours || 1),
  }));

  const pdfTitle = buildPopSummaryTitle(req, fromDate, toDate);
  const html = await ejs.renderFile(POP_SUMMARY_TEMPLATE, {
    records,
    pdfTitle,
    popName: textOrDash(req.user.name),
    department: req.user.department,
    fromLabel: formatDate(fromDate),
    toLabel: formatDate(toDate),
    generatedAt: new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()),
  });
  const pdfBuffer = await generatePDF(html);
  const filename = buildPopSummaryFilename(req, fromDate, toDate);

  res.status(200);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.end(pdfBuffer);
});
