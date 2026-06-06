import mongoose from 'mongoose';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success, paginated } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, ROLES, AUDIT_ACTIONS } from '../constants/index.js';
import { hashPassword, generateRandomPassword } from '../utils/password.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { createAuditLog } from '../services/auditLog.service.js';
import { toPublicUser } from '../utils/userMapper.js';

async function generateNextPopId() {
  const pops = await User.find({
    role: ROLES.POP,
    popId: { $regex: /^POP\d+$/i },
  }).select('popId');
  let max = 0;
  for (const p of pops) {
    const n = parseInt(String(p.popId).replace(/^POP/i, ''), 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `POP${String(max + 1).padStart(3, '0')}`;
}

export const createUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    role,
    department,
    phone,
    designation,
    employeeId,
  } = req.body;

  let finalEmail = email?.trim() || '';
  let popId = null;
  let finalEmployeeId = employeeId?.trim() || null;

  if (role === ROLES.POP) {
    popId = await generateNextPopId();
    finalEmail = finalEmail || `${popId.toLowerCase()}@vnrvjiet.in`;
  }

  const plainPassword = generateRandomPassword(10);
  const passwordHash = await hashPassword(plainPassword);

  const doc = {
    name: name.trim(),
    email: finalEmail.toLowerCase(),
    password: passwordHash,
    role,
    department: department.trim(),
    phone,
    designation: designation || undefined,
    status: 'ACTIVE',
    createdBy: new mongoose.Types.ObjectId(req.user.userId),
  };

  if (role === ROLES.POP) {
    doc.popId = popId;
  } else {
    doc.employeeId = finalEmployeeId;
  }

  let user;
  try {
    user = await User.create(doc);
  } catch (e) {
    if (e.code === 11000) {
      throw new AppError(
        'User with this email/popId/employeeId already exists',
        409,
        ERROR_CODES.DUPLICATE_USER
      );
    }
    throw e;
  }

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.USER_CREATED,
    entityType: 'USER',
    entityId: user._id,
    description: `Created user ${user.name} (${user.role})`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  const identifier =
    user.role === ROLES.POP ? user.popId : user.email;

  return success(
    res,
    {
      userId: user._id,
      credentials: {
        identifier,
        password: plainPassword,
        loginUrl: '/login',
      },
      user: toPublicUser(user),
    },
    'User created successfully',
    201
  );
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortOrder } = parsePagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const q = req.query.search.trim();
    filter.$or = [
      { name: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
      { popId: new RegExp(q, 'i') },
      { employeeId: new RegExp(q, 'i') },
    ];
  }

  const sortField = req.query.sortBy || 'createdAt';
  const sort = { [sortField]: sortOrder };

  const [items, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return paginated(
    res,
    items.map((u) => {
      delete u.password;
      return u;
    }),
    buildPaginationMeta(page, limit, total)
  );
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('createdBy', 'name _id');
  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }
  const u = toPublicUser(user);
  if (user.createdBy) {
    u.createdBy = { _id: user.createdBy._id, name: user.createdBy.name };
  }
  return success(res, u, undefined, 200);
});

export const listPOPs = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.HOD && !req.user.department) {
    return success(res, [], undefined, 200);
  }
  const filter = { role: ROLES.POP };
  if (req.user.role === ROLES.HOD && req.user.department) {
    filter.department = req.user.department;
  } else if (req.query.department) {
    filter.department = req.query.department;
  }
  if (req.query.status) filter.status = req.query.status;
  else filter.status = 'ACTIVE';

  const pops = await User.find(filter)
    .select('name popId department phone _id')
    .sort({ name: 1 })
    .lean();

  return success(res, pops, undefined, 200);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const { name, email, department, phone, designation } = req.body;
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email.toLowerCase();
  if (department !== undefined) user.department = department;
  if (phone !== undefined) user.phone = phone;
  if (designation !== undefined) user.designation = designation;

  try {
    await user.save();
  } catch (e) {
    if (e.code === 11000) {
      throw new AppError('Email already in use', 409, ERROR_CODES.DUPLICATE_USER);
    }
    throw e;
  }

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.USER_UPDATED,
    entityType: 'USER',
    entityId: user._id,
    description: `Updated user ${user.name}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(res, toPublicUser(user), 'User updated successfully', 200);
});

export const activateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  user.status = 'ACTIVE';
  await user.save();
  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.USER_ACTIVATED,
    entityType: 'USER',
    entityId: user._id,
    description: `Activated user ${user.name}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  return success(res, null, 'User activated successfully', 200);
});

export const deactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  user.status = 'INACTIVE';
  await user.save();
  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.USER_DEACTIVATED,
    entityType: 'USER',
    entityId: user._id,
    description: `Deactivated user ${user.name}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  return success(res, null, 'User deactivated successfully', 200);
});

export const resetUserPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  const newPassword = generateRandomPassword(12);
  user.password = await hashPassword(newPassword);
  await user.save();

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.PASSWORD_RESET,
    entityType: 'USER',
    entityId: user._id,
    description: `Admin reset password for ${user.name}`,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(
    res,
    { newPassword },
    'Password reset successfully',
    200
  );
});
