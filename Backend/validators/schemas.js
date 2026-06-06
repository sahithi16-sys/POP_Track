import Joi from 'joi';
import { ROLES, PAYMENT_MODE } from '../constants/index.js';

export const loginSchema = Joi.object({
  identifier: Joi.string().required().trim(),
  password: Joi.string().required(),
});

export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required().messages({
    'any.only': 'confirmPassword must match newPassword',
  }),
});

export const forgotPasswordSchema = Joi.object({
  identifier: Joi.string().required().trim(),
});

export const resetPasswordSchema = Joi.object({
  resetToken: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required(),
});

export const createUserSchema = Joi.object({
  name: Joi.string().required().trim(),
  email: Joi.when('role', {
    is: ROLES.POP,
    then: Joi.string().email().lowercase().optional().allow('', null),
    otherwise: Joi.string().email().lowercase().required(),
  }),
  role: Joi.string()
    .valid(ROLES.POP, ROLES.HOD, ROLES.COORDINATOR)
    .required(),
  department: Joi.string().required().trim(),
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{9,14}$/)
    .required()
    .messages({ 'string.pattern.base': 'Invalid phone number' }),
  designation: Joi.string().allow('', null),
  employeeId: Joi.when('role', {
    is: Joi.valid(ROLES.HOD, ROLES.COORDINATOR),
    then: Joi.string().required().trim(),
    otherwise: Joi.string().allow('', null).optional(),
  }),
});

export const updateUserSchema = Joi.object({
  name: Joi.string().trim(),
  email: Joi.string().email().lowercase(),
  department: Joi.string().trim(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{9,14}$/),
  designation: Joi.string().allow('', null),
}).min(1);

export const userListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  role: Joi.string().valid(ROLES.POP, ROLES.HOD, ROLES.COORDINATOR),
  department: Joi.string(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE'),
  search: Joi.string(),
  sortBy: Joi.string(),
  sortOrder: Joi.string().valid('asc', 'desc'),
});

export const popsQuerySchema = Joi.object({
  department: Joi.string(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE'),
});

export const createLectureSchema = Joi.object({
  lectureName: Joi.string().allow('', null),
  popId: Joi.string().required(),
  department: Joi.string().required(),
  lectureDate: Joi.date().iso().required(),
  amountPerSession: Joi.number().min(0),
  isDraft: Joi.boolean(),
  subject: Joi.string().allow('', null),
  subjectCode: Joi.string().allow('', null),
});

export const updateLectureSchema = Joi.object({
  lectureName: Joi.string().allow('', null),
  popId: Joi.string(),
  coordinatorId: Joi.string(),
  department: Joi.string(),
  lectureDate: Joi.date().iso(),
  amountPerSession: Joi.number().min(0),
  conceptsExplained: Joi.string().allow('', null),
  attendeesCount: Joi.number().min(0),
  attendeesList: Joi.array().items(Joi.string()),
  subject: Joi.string().allow('', null),
  subjectCode: Joi.string().allow('', null),
  teachingHours: Joi.number().min(1),
  numberOfDays: Joi.number().min(1),
}).min(1);

export const completeLectureSchema = Joi.object({
  lectureName: Joi.string().allow('', null),
  conceptsExplained: Joi.string().required(),
  attendeesCount: Joi.number().integer().min(0).required(),
  attendeesList: Joi.array().items(Joi.string()),
  subject: Joi.string().trim().min(1).required(),
  subjectCode: Joi.string().trim().min(1).required(),
  teachingHours: Joi.number().integer().min(1).required(),
  numberOfDays: Joi.number().integer().min(1).required(),
});

export const cancelLectureSchema = Joi.object({
  cancellationReason: Joi.string().required().trim(),
});

export const lectureListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  status: Joi.string().valid('UPCOMING', 'COMPLETED', 'CANCELLED'),
  department: Joi.string(),
  popId: Joi.string(),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
  isDraft: Joi.boolean(),
  search: Joi.string(),
  sortBy: Joi.string(),
  sortOrder: Joi.string().valid('asc', 'desc'),
});

export const paymentListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  paymentStatus: Joi.string().valid(
    'TO_BE_PAID',
    'CONFIRMATION_PENDING',
    'COMPLETED',
    'CANCELLED'
  ),
  popId: Joi.string(),
  department: Joi.string(),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
  sortBy: Joi.string(),
  sortOrder: Joi.string().valid('asc', 'desc'),
});

export const paymentSummaryQuerySchema = Joi.object({
  popId: Joi.string(),
  department: Joi.string(),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
});

export const markPaidSchema = Joi.object({
  transactionReference: Joi.string().allow('', null),
  paymentMode: Joi.string().valid(...Object.values(PAYMENT_MODE)),
  remarks: Joi.string().allow('', null),
});

export const confirmReceivedSchema = Joi.object({
  remarks: Joi.string().allow('', null),
});

export const profileUpdateSchema = Joi.object({
  name: Joi.string().trim(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{9,14}$/),
  designation: Joi.string().allow('', null),
})
  .or('name', 'phone', 'designation')
  .messages({ 'object.missing': 'At least one of name, phone, designation is required' });

export const profileImageSchema = Joi.object({
  imageBase64: Joi.string().required().max(8 * 1024 * 1024),
});

export const notificationListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  isRead: Joi.boolean(),
  type: Joi.string(),
});

export const departmentListQuerySchema = Joi.object({
  isActive: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')),
});

export const departmentCreateSchema = Joi.object({
  code: Joi.string().required().uppercase().trim(),
  name: Joi.string().required().trim(),
  hodId: Joi.string().allow(null, ''),
});

export const departmentUpdateSchema = Joi.object({
  name: Joi.string().trim(),
  hodId: Joi.string().allow(null, ''),
  isActive: Joi.boolean(),
}).min(1);

export const auditLogQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(200),
  userId: Joi.string(),
  action: Joi.string(),
  entityType: Joi.string(),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
});

export const settingUpdateSchema = Joi.object({
  value: Joi.any().required(),
});

export const dashboardQuerySchema = Joi.object({
  fromDate: Joi.date().iso().optional(),
  toDate: Joi.date().iso().optional(),
});

export const monthlyReportQuerySchema = Joi.object({
  month: Joi.number().integer().min(1).max(12).required(),
  year: Joi.number().integer().min(2000).max(2100).required(),
  department: Joi.string().allow(''),
  format: Joi.string().valid('json', 'csv', 'pdf'),
});

export const popPerformanceQuerySchema = Joi.object({
  popId: Joi.string(),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
  department: Joi.string(),
  format: Joi.string().valid('json', 'csv', 'pdf'),
});

export const paymentReportQuerySchema = Joi.object({
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso(),
  paymentStatus: Joi.string(),
  department: Joi.string(),
  format: Joi.string().valid('json', 'csv', 'pdf'),
});

export const coordinatorReportQuerySchema = Joi.object({
  popId: Joi.string().required().trim(),
  month: Joi.number().integer().min(1).max(12).required(),
  year: Joi.number().integer().min(2000).max(2100).required(),
});
