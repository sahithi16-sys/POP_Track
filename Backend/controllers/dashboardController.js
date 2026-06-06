import mongoose from 'mongoose';
import User from '../models/User.js';
import Lecture from '../models/Lecture.js';
import Payment from '../models/Payment.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { ROLES, LECTURE_STATUS, PAYMENT_STATUS } from '../constants/index.js';

function dateRange(query) {
  const r = {};
  if (query.fromDate) r.$gte = new Date(query.fromDate);
  if (query.toDate) r.$lte = new Date(query.toDate);
  return Object.keys(r).length ? r : null;
}

export const coordinatorDashboard = asyncHandler(async (req, res) => {
  const dr = dateRange(req.query);
  const lectureFilter = dr ? { lectureDate: dr } : {};
  const payFilter = dr ? { createdAt: dr } : {};

  const [
    totalPOPs,
    activePOPs,
    lectures,
    paymentsAgg,
    recentLectures,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.POP }),
    User.countDocuments({ role: ROLES.POP, status: 'ACTIVE' }),
    Lecture.find(lectureFilter).lean(),
    Payment.find(payFilter).lean(),
    Lecture.find(lectureFilter)
      .sort({ lectureDate: -1 })
      .limit(10)
      .select('lectureName popName department lectureDate status amountPerSession')
      .lean(),
  ]);

  const upcoming = lectures.filter((l) => l.status === LECTURE_STATUS.UPCOMING).length;
  const completed = lectures.filter((l) => l.status === LECTURE_STATUS.COMPLETED).length;
  const cancelled = lectures.filter((l) => l.status === LECTURE_STATUS.CANCELLED).length;

  let totalPayments = 0;
  let pendingPayments = 0;
  let completedPayments = 0;
  for (const p of paymentsAgg) {
    totalPayments += p.amount;
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) completedPayments += p.amount;
    else if (p.paymentStatus !== PAYMENT_STATUS.CANCELLED) pendingPayments += p.amount;
  }

  const pendingActions = {
    lecturesAwaitingCompletion: await Lecture.countDocuments({
      status: LECTURE_STATUS.UPCOMING,
      isCompletedByPOP: false,
      isDraft: false,
    }),
    paymentsAwaitingConfirmation: await Payment.countDocuments({
      paymentStatus: PAYMENT_STATUS.CONFIRMATION_PENDING,
    }),
  };

  const deptMap = {};
  for (const l of lectures) {
    if (!l.department) continue;
    if (!deptMap[l.department]) deptMap[l.department] = { lectureCount: 0, totalAmount: 0 };
    deptMap[l.department].lectureCount += 1;
    deptMap[l.department].totalAmount += l.amountPerSession || 0;
  }
  const departmentWiseStats = Object.entries(deptMap).map(([department, v]) => ({
    department,
    ...v,
  }));

  return success(
    res,
    {
      metrics: {
        totalPOPs,
        activePOPs,
        totalLectures: lectures.length,
        upcomingLectures: upcoming,
        completedLectures: completed,
        cancelledLectures: cancelled,
        totalPayments,
        pendingPayments,
        completedPayments: completedPayments,
      },
      recentLectures,
      pendingActions,
      departmentWiseStats,
      monthlyTrends: [],
    },
    undefined,
    200
  );
});

export const hodDashboard = asyncHandler(async (req, res) => {
  const dept = req.user.department;
  if (!dept) {
    return success(res, { department: null, metrics: {}, recentLectures: [] }, undefined, 200);
  }

  const lectures = await Lecture.find({ department: dept }).lean();
  const lecIds = lectures.map((l) => l._id);
  const payments = await Payment.find({ lectureId: { $in: lecIds } }).lean();

  const pops = await User.find({ role: ROLES.POP, department: dept }).lean();

  let totalPayments = 0;
  let completedPay = 0;
  let pendingPay = 0;
  for (const p of payments) {
    totalPayments += p.amount;
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) completedPay += p.amount;
    else if (p.paymentStatus !== PAYMENT_STATUS.CANCELLED) pendingPay += p.amount;
  }

  return success(
    res,
    {
      department: dept,
      metrics: {
        totalPOPs: pops.length,
        totalLectures: lectures.length,
        completedLectures: lectures.filter((l) => l.status === LECTURE_STATUS.COMPLETED).length,
        upcomingLectures: lectures.filter((l) => l.status === LECTURE_STATUS.UPCOMING).length,
        totalPayments,
        completedPayments: completedPay,
        pendingPayments: pendingPay,
      },
      popPerformance: [],
      recentLectures: lectures
        .sort((a, b) => new Date(b.lectureDate) - new Date(a.lectureDate))
        .slice(0, 10)
        .map((l) => ({
          _id: l._id,
          lectureName: l.lectureName,
          popName: l.popName,
          lectureDate: l.lectureDate,
          status: l.status,
          attendeesCount: l.attendeesCount,
        })),
      monthlyTrends: [],
    },
    undefined,
    200
  );
});

export const popDashboard = asyncHandler(async (req, res) => {
  const popId = new mongoose.Types.ObjectId(req.user.userId);
  const lectures = await Lecture.find({ popId }).lean();
  const payments = await Payment.find({ popId }).lean();

  const completed = lectures.filter((l) => l.status === LECTURE_STATUS.COMPLETED);
  const upcoming = lectures.filter((l) => l.status === LECTURE_STATUS.UPCOMING);

  let totalEarned = 0;
  let received = 0;
  let pendingConf = 0;
  for (const p of payments) {
    totalEarned += p.amount;
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) received += p.amount;
    else if (p.paymentStatus === PAYMENT_STATUS.CONFIRMATION_PENDING) pendingConf += p.amount;
  }

  const avgAtt =
    completed.length && completed.reduce((s, l) => s + (l.attendeesCount || 0), 0) / completed.length;

  return success(
    res,
    {
      metrics: {
        totalLectures: lectures.length,
        completedLectures: completed.length,
        upcomingLectures: upcoming.length,
        totalEarned,
        amountReceived: received,
        pendingConfirmation: pendingConf,
        avgAttendeesPerLecture: Math.round(avgAtt) || 0,
      },
      recentLectures: lectures
        .filter((l) => l.status === LECTURE_STATUS.COMPLETED)
        .slice(-5)
        .reverse(),
      upcomingLectures: upcoming.slice(0, 5),
      pendingActions: {
        lecturesAwaitingCompletion: await Lecture.countDocuments({
          popId,
          status: LECTURE_STATUS.UPCOMING,
          isCompletedByPOP: false,
        }),
        paymentsAwaitingConfirmation: await Payment.countDocuments({
          popId,
          paymentStatus: PAYMENT_STATUS.CONFIRMATION_PENDING,
        }),
      },
      monthlyEarnings: [],
    },
    undefined,
    200
  );
});
