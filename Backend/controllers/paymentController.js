import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import Lecture from '../models/Lecture.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success, paginated } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import {
  ERROR_CODES,
  ROLES,
  PAYMENT_STATUS,
  AUDIT_ACTIONS,
} from '../constants/index.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createAuditLog } from '../services/auditLog.service.js';
import { createNotification } from '../services/notification.service.js';

async function lectureIdsForDepartment(department) {
  const lecs = await Lecture.find({ department }).select('_id').lean();
  return lecs.map((l) => l._id);
}

export const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortOrder } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === ROLES.POP) {
    filter.popId = new mongoose.Types.ObjectId(req.user.userId);
  } else if (req.user.role === ROLES.HOD && req.user.department) {
    filter.lectureId = { $in: await lectureIdsForDepartment(req.user.department) };
  }

  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.popId) filter.popId = new mongoose.Types.ObjectId(req.query.popId);

  const lectureQuery = {};
  if (req.query.department) lectureQuery.department = req.query.department;
  if (req.query.fromDate || req.query.toDate) {
    lectureQuery.lectureDate = {};
    if (req.query.fromDate) lectureQuery.lectureDate.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) lectureQuery.lectureDate.$lte = new Date(req.query.toDate);
  }

  if (Object.keys(lectureQuery).length) {
    const lecs = await Lecture.find(lectureQuery).select('_id').lean();
    const ids = lecs.map((l) => l._id);
    if (filter.lectureId?.$in) {
      const allowed = new Set(ids.map((id) => id.toString()));
      filter.lectureId = {
        $in: filter.lectureId.$in.filter((id) => allowed.has(id.toString())),
      };
    } else {
      filter.lectureId = { $in: ids };
    }
  }

  const sortField = req.query.sortBy || 'createdAt';
  const sort = { [sortField]: sortOrder };

  const [items, total] = await Promise.all([
    Payment.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);

  const enriched = await enrichPayments(items);
  return paginated(res, enriched, buildPaginationMeta(page, limit, total));
});

async function enrichPayments(items) {
  const out = [];
  for (const p of items) {
    const lec = await Lecture.findById(p.lectureId)
      .select('lectureName lectureDate department')
      .lean();
    out.push({
      ...p,
      lectureName: lec?.lectureName,
      lectureDate: lec?.lectureDate,
      department: lec?.department,
    });
  }
  return out;
}

export const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404, ERROR_CODES.NOT_FOUND);

  if (req.user.role === ROLES.POP && payment.popId.toString() !== req.user.userId) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }

  const lecture = await Lecture.findById(payment.lectureId);
  if (
    req.user.role === ROLES.HOD &&
    req.user.department &&
    lecture?.department !== req.user.department
  ) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }

  const coord = await User.findById(payment.coordinatorId).select('name');

  const data = payment.toObject();
  data.lecture = lecture
    ? {
        _id: lecture._id,
        lectureName: lecture.lectureName,
        lectureDate: lecture.lectureDate,
        department: lecture.department,
        conceptsExplained: lecture.conceptsExplained,
        attendeesCount: lecture.attendeesCount,
      }
    : null;
  data.coordinatorName = coord?.name;
  data.department = lecture?.department;

  return success(res, data, undefined, 200);
});

export const getPaymentByLectureId = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    lectureId: req.params.lectureId,
  });
  if (!payment) throw new AppError('Payment not found', 404, ERROR_CODES.NOT_FOUND);

  if (req.user.role === ROLES.POP && payment.popId.toString() !== req.user.userId) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }

  return success(res, payment.toObject(), undefined, 200);
});

export const paymentSummary = asyncHandler(async (req, res) => {
  const match = {};
  if (req.user.role === ROLES.POP) {
    match.popId = new mongoose.Types.ObjectId(req.user.userId);
  } else if (req.user.role === ROLES.HOD && req.user.department) {
    match.lectureId = { $in: await lectureIdsForDepartment(req.user.department) };
  }
  if (req.query.popId) match.popId = new mongoose.Types.ObjectId(req.query.popId);
  if (req.query.department) {
    const ids = await Lecture.find({ department: req.query.department }).distinct('_id');
    match.lectureId = match.lectureId?.$in
      ? { $in: match.lectureId.$in.filter((id) => ids.some((x) => x.equals(id))) }
      : { $in: ids };
  }

  const payments = await Payment.find(match).lean();
  const summary = {
    totalAmount: 0,
    toBePaid: { count: 0, amount: 0 },
    confirmationPending: { count: 0, amount: 0 },
    completed: { count: 0, amount: 0 },
    cancelled: { count: 0, amount: 0 },
  };

  for (const p of payments) {
    summary.totalAmount += p.amount;
    const key =
      p.paymentStatus === PAYMENT_STATUS.TO_BE_PAID
        ? 'toBePaid'
        : p.paymentStatus === PAYMENT_STATUS.CONFIRMATION_PENDING
          ? 'confirmationPending'
          : p.paymentStatus === PAYMENT_STATUS.COMPLETED
            ? 'completed'
            : 'cancelled';
    summary[key].count += 1;
    summary[key].amount += p.amount;
  }

  return success(res, summary, undefined, 200);
});

export const markPaid = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404, ERROR_CODES.NOT_FOUND);
  if (payment.paymentStatus !== PAYMENT_STATUS.TO_BE_PAID) {
    throw new AppError('Payment is not in TO_BE_PAID status', 400, ERROR_CODES.BAD_REQUEST);
  }

  payment.paymentStatus = PAYMENT_STATUS.CONFIRMATION_PENDING;
  payment.paidByCoordinatorAt = new Date();
  payment.coordinatorId = new mongoose.Types.ObjectId(req.user.userId);
  if (req.body.transactionReference) payment.transactionReference = req.body.transactionReference;
  if (req.body.paymentMode) payment.paymentMode = req.body.paymentMode;
  if (req.body.remarks) payment.remarks = req.body.remarks;
  await payment.save();

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.PAYMENT_MARKED_PAID,
    entityType: 'PAYMENT',
    entityId: payment._id,
    description: 'Coordinator marked payment as paid',
    changes: { paymentStatus: { before: PAYMENT_STATUS.TO_BE_PAID, after: PAYMENT_STATUS.CONFIRMATION_PENDING } },
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  await createNotification({
    userId: payment.popId,
    type: 'PAYMENT_DONE',
    title: 'Payment processed',
    message: 'Coordinator marked your payment as paid — please confirm receipt',
    relatedEntityType: 'PAYMENT',
    relatedEntityId: payment._id,
    actionUrl: '/pop/payments',
  });

  return success(
    res,
    {
      _id: payment._id,
      paymentStatus: payment.paymentStatus,
      paidByCoordinatorAt: payment.paidByCoordinatorAt,
      transactionReference: payment.transactionReference,
      paymentMode: payment.paymentMode,
    },
    'Payment marked as paid. Awaiting POP confirmation.',
    200
  );
});

export const confirmReceived = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404, ERROR_CODES.NOT_FOUND);
  if (payment.popId.toString() !== req.user.userId) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }
  if (payment.paymentStatus !== PAYMENT_STATUS.CONFIRMATION_PENDING) {
    throw new AppError('Payment is not awaiting confirmation', 400, ERROR_CODES.BAD_REQUEST);
  }

  payment.paymentStatus = PAYMENT_STATUS.COMPLETED;
  payment.receivedByPOPAt = new Date();
  if (req.body.remarks) payment.remarks = req.body.remarks;
  await payment.save();

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.PAYMENT_CONFIRMED,
    entityType: 'PAYMENT',
    entityId: payment._id,
    description: 'POP confirmed payment received',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  const coord = await User.findById(payment.coordinatorId);
  if (coord) {
    await createNotification({
      userId: coord._id,
      type: 'PAYMENT_RECEIVED',
      title: 'Payment confirmed',
      message: `${payment.popName} confirmed payment receipt`,
      relatedEntityType: 'PAYMENT',
      relatedEntityId: payment._id,
      actionUrl: '/coordinator/payments',
    });
  }

  return success(
    res,
    {
      _id: payment._id,
      paymentStatus: payment.paymentStatus,
      receivedByPOPAt: payment.receivedByPOPAt,
    },
    'Payment confirmed as received',
    200
  );
});
