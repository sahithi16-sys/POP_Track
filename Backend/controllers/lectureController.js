import mongoose from 'mongoose';
import Lecture from '../models/Lecture.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success, paginated } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, ROLES, LECTURE_STATUS, PAYMENT_STATUS, AUDIT_ACTIONS } from '../constants/index.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { getDefaultAmountPerSession } from '../utils/settings.js';
import { createAuditLog } from '../services/auditLog.service.js';
import { createNotification } from '../services/notification.service.js';

function lectureFilterForRole(req) {
  const base = {};
  if (req.user.role === ROLES.POP) {
    base.popId = new mongoose.Types.ObjectId(req.user.userId);
  } else if (req.user.role === ROLES.HOD && req.user.department) {
    base.department = req.user.department;
  }
  return base;
}

export const createLecture = asyncHandler(async (req, res) => {
  const {
    lectureName,
    popId,
    department,
    lectureDate,
    amountPerSession,
    isDraft,
    subject,
    subjectCode,
  } = req.body;

  const pop = await User.findById(popId);
  if (!pop || pop.role !== ROLES.POP) {
    throw new AppError('Invalid POP', 400, ERROR_CODES.BAD_REQUEST);
  }

  let amount = amountPerSession;
  if (amount == null) {
    amount = await getDefaultAmountPerSession();
  }

  if (subject !== undefined && !subject.trim()) {
    throw new AppError('Subject cannot be empty', 400, ERROR_CODES.BAD_REQUEST);
  }
  if (subjectCode !== undefined && !subjectCode.trim()) {
    throw new AppError('Subject Code cannot be empty', 400, ERROR_CODES.BAD_REQUEST);
  }

  const lecture = await Lecture.create({
    lectureName: lectureName || '',
    popId: pop._id,
    popName: pop.name,
    coordinatorId: new mongoose.Types.ObjectId(req.user.userId),
    department,
    lectureDate: new Date(lectureDate),
    status: LECTURE_STATUS.UPCOMING,
    amountPerSession: amount,
    isDraft: Boolean(isDraft),
    isCompletedByPOP: false,
    subject: subject?.trim() || undefined,
    subjectCode: subjectCode?.trim() || undefined,
  });

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.LECTURE_CREATED,
    entityType: 'LECTURE',
    entityId: lecture._id,
    description: `Created lecture ${lecture.lectureName || 'Untitled'}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  if (!isDraft) {
    await createNotification({
      userId: pop._id,
      type: 'LECTURE_ASSIGNED',
      title: 'New lecture scheduled',
      message: `A new lecture has been scheduled for ${department}`,
      relatedEntityType: 'LECTURE',
      relatedEntityId: lecture._id,
      actionUrl: '/pop/lectures',
    });
  }

  return success(res, lecture.toObject(), 'Lecture created successfully', 201);
});

export const listLectures = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortOrder } = parsePagination(req.query);
  const filter = { ...lectureFilterForRole(req) };

  if (req.query.status) filter.status = req.query.status;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.popId) filter.popId = new mongoose.Types.ObjectId(req.query.popId);
  if (req.query.isDraft !== undefined) filter.isDraft = req.query.isDraft;
  if (req.query.fromDate || req.query.toDate) {
    filter.lectureDate = {};
    if (req.query.fromDate) filter.lectureDate.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.lectureDate.$lte = new Date(req.query.toDate);
  }
  if (req.query.search) {
    const q = req.query.search.trim();
    filter.$or = [
      { lectureName: new RegExp(q, 'i') },
      { popName: new RegExp(q, 'i') },
    ];
  }

  const sortField = req.query.sortBy || 'lectureDate';
  const sort = { [sortField]: sortOrder };

  const [items, total] = await Promise.all([
    Lecture.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Lecture.countDocuments(filter),
  ]);

  return paginated(res, items, buildPaginationMeta(page, limit, total));
});

export const getLectureById = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) {
    throw new AppError('Lecture not found', 404, ERROR_CODES.NOT_FOUND);
  }

  if (req.user.role === ROLES.POP && lecture.popId.toString() !== req.user.userId) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }
  if (
    req.user.role === ROLES.HOD &&
    req.user.department &&
    lecture.department !== req.user.department
  ) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }

  const coord = await User.findById(lecture.coordinatorId).select('name');
  const payment = await Payment.findOne({ lectureId: lecture._id }).lean();

  const data = lecture.toObject();
  data.coordinatorName = coord?.name;
  if (payment) {
    data.payment = {
      _id: payment._id,
      amount: payment.amount,
      paymentStatus: payment.paymentStatus,
      paidByCoordinatorAt: payment.paidByCoordinatorAt,
      receivedByPOPAt: payment.receivedByPOPAt,
    };
  }

  return success(res, data, undefined, 200);
});

export const updateLecture = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) throw new AppError('Lecture not found', 404, ERROR_CODES.NOT_FOUND);

  const body = req.body;
  const userRole = req.user.role;

  // Role-based field updates
  if (userRole === ROLES.POP || userRole === ROLES.COORDINATOR) {
    if (body.subject !== undefined) {
      if (!body.subject.trim()) throw new AppError('Subject cannot be empty', 400, ERROR_CODES.BAD_REQUEST);
      lecture.subject = body.subject;
    }
    if (body.subjectCode !== undefined) {
      if (!body.subjectCode.trim()) throw new AppError('Subject Code cannot be empty', 400, ERROR_CODES.BAD_REQUEST);
      lecture.subjectCode = body.subjectCode;
    }
  }

  if (userRole === ROLES.POP) {
    if (body.teachingHours !== undefined) {
      if (body.teachingHours < 1) throw new AppError('Teaching hours must be at least 1', 400, ERROR_CODES.BAD_REQUEST);
      lecture.teachingHours = body.teachingHours;
    }
    if (body.numberOfDays !== undefined) {
      if (body.numberOfDays < 1) throw new AppError('Number of days must be at least 1', 400, ERROR_CODES.BAD_REQUEST);
      lecture.numberOfDays = body.numberOfDays;
    }
    if (body.coordinatorId !== undefined) {
      const coord = await User.findById(body.coordinatorId);
      if (!coord || coord.role !== ROLES.COORDINATOR) {
        throw new AppError('Invalid Coordinator', 400, ERROR_CODES.BAD_REQUEST);
      }
      lecture.coordinatorId = body.coordinatorId;
    }
    // Allow POP to edit completed lecture details
    if (lecture.isCompletedByPOP) {
      if (body.attendeesCount !== undefined) lecture.attendeesCount = body.attendeesCount;
      if (body.attendeesList !== undefined) lecture.attendeesList = body.attendeesList;
      if (body.conceptsExplained !== undefined) lecture.conceptsExplained = body.conceptsExplained;
    }
  }

  // Existing fields (assuming COORDINATOR can update these)
  if (body.lectureName !== undefined) lecture.lectureName = body.lectureName;
  if (body.department !== undefined) lecture.department = body.department;
  if (body.lectureDate !== undefined) lecture.lectureDate = new Date(body.lectureDate);
  if (body.amountPerSession !== undefined) lecture.amountPerSession = body.amountPerSession;
  if (body.conceptsExplained !== undefined) lecture.conceptsExplained = body.conceptsExplained;
  if (body.attendeesCount !== undefined) lecture.attendeesCount = body.attendeesCount;
  if (body.attendeesList !== undefined) lecture.attendeesList = body.attendeesList;

  if (body.popId) {
    const pop = await User.findById(body.popId);
    if (!pop || pop.role !== ROLES.POP) {
      throw new AppError('Invalid POP', 400, ERROR_CODES.BAD_REQUEST);
    }
    lecture.popId = pop._id;
    lecture.popName = pop.name;

    await Payment.updateMany(
      { lectureId: lecture._id },
      { popId: pop._id, popName: pop.name }
    );
  }

  lecture.lastModifiedBy = new mongoose.Types.ObjectId(req.user.userId);
  await lecture.save();

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.LECTURE_UPDATED,
    entityType: 'LECTURE',
    entityId: lecture._id,
    description: `Updated lecture ${lecture.lectureName}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(res, lecture.toObject(), 'Lecture updated successfully', 200);
});

export const completeLecture = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) throw new AppError('Lecture not found', 404, ERROR_CODES.NOT_FOUND);

  if (lecture.popId.toString() !== req.user.userId) {
    throw new AppError('You can only complete your own lectures', 403, ERROR_CODES.FORBIDDEN);
  }

  const {
    lectureName,
    conceptsExplained,
    attendeesCount,
    attendeesList,
    subject,
    subjectCode,
    teachingHours,
    numberOfDays,
  } = req.body;

  if (lectureName) lecture.lectureName = lectureName;
  if (subject === undefined || !subject.trim()) {
    throw new AppError('Subject is required', 400, ERROR_CODES.BAD_REQUEST);
  }
  if (subjectCode === undefined || !subjectCode.trim()) {
    throw new AppError('Subject Code is required', 400, ERROR_CODES.BAD_REQUEST);
  }
  if (teachingHours === undefined || teachingHours < 1) {
    throw new AppError('Teaching hours must be at least 1', 400, ERROR_CODES.BAD_REQUEST);
  }
  if (numberOfDays === undefined || numberOfDays < 1) {
    throw new AppError('Number of days must be at least 1', 400, ERROR_CODES.BAD_REQUEST);
  }

  lecture.subject = subject;
  lecture.subjectCode = subjectCode;
  lecture.teachingHours = teachingHours;
  lecture.numberOfDays = numberOfDays;
  lecture.conceptsExplained = conceptsExplained;
  lecture.attendeesCount = attendeesCount;
  lecture.attendeesList = attendeesList || [];
  lecture.status = LECTURE_STATUS.COMPLETED;
  lecture.isCompletedByPOP = true;
  lecture.completedAt = new Date();

  await lecture.save();

  const existingPay = await Payment.findOne({ lectureId: lecture._id });
  if (!existingPay) {
    await Payment.insertMany(
      [
        {
          lectureId: lecture._id,
          popId: lecture.popId,
          popName: lecture.popName,
          coordinatorId: lecture.coordinatorId,
          amount: lecture.amountPerSession,
          paymentStatus: PAYMENT_STATUS.TO_BE_PAID,
        },
      ]
    );
  }

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.LECTURE_COMPLETED,
    entityType: 'LECTURE',
    entityId: lecture._id,
    description: `Completed lecture ${lecture.lectureName}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  const coord = await User.findById(lecture.coordinatorId);
  if (coord) {
    await createNotification({
      userId: coord._id,
      type: 'LECTURE_COMPLETED',
      title: 'Lecture completed',
      message: `${lecture.popName} completed a lecture`,
      relatedEntityType: 'LECTURE',
      relatedEntityId: lecture._id,
      actionUrl: '/coordinator/lectures',
    });
  }

  return success(
    res,
    {
      _id: lecture._id,
      lectureName: lecture.lectureName,
      subject: lecture.subject,
      subjectCode: lecture.subjectCode,
      teachingHours: lecture.teachingHours,
      numberOfDays: lecture.numberOfDays,
      conceptsExplained: lecture.conceptsExplained,
      attendeesCount: lecture.attendeesCount,
      status: lecture.status,
      isCompletedByPOP: lecture.isCompletedByPOP,
      completedAt: lecture.completedAt,
    },
    'Lecture marked as completed successfully',
    200
  );
});

export const cancelLecture = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) throw new AppError('Lecture not found', 404, ERROR_CODES.NOT_FOUND);

  lecture.status = LECTURE_STATUS.CANCELLED;
  lecture.cancelledAt = new Date();
  lecture.cancelledBy = new mongoose.Types.ObjectId(req.user.userId);
  lecture.cancellationReason = req.body.cancellationReason;
  await lecture.save();

  await Payment.updateMany(
    { lectureId: lecture._id },
    { paymentStatus: PAYMENT_STATUS.CANCELLED }
  );

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.LECTURE_CANCELLED,
    entityType: 'LECTURE',
    entityId: lecture._id,
    description: `Cancelled lecture: ${req.body.cancellationReason}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  const pop = await User.findById(lecture.popId);
  if (pop) {
    await createNotification({
      userId: pop._id,
      type: 'LECTURE_CANCELLED',
      title: 'Lecture cancelled',
      message: `A lecture was cancelled: ${lecture.lectureName}`,
      relatedEntityType: 'LECTURE',
      relatedEntityId: lecture._id,
      actionUrl: '/pop/lectures',
    });
  }

  return success(res, null, 'Lecture cancelled successfully', 200);
});

export const deleteDraftLecture = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) throw new AppError('Lecture not found', 404, ERROR_CODES.NOT_FOUND);
  if (!lecture.isDraft) {
    throw new AppError('Only draft lectures can be deleted', 400, ERROR_CODES.BAD_REQUEST);
  }
  await Lecture.deleteOne({ _id: lecture._id });
  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.LECTURE_DELETED,
    entityType: 'LECTURE',
    entityId: lecture._id,
    description: 'Deleted draft lecture',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  return success(res, null, 'Draft lecture deleted successfully', 200);
});
