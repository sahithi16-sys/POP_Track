import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/index.js';
import { findUserByIdentifier } from '../utils/userQuery.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  signPasswordResetToken,
  verifyPasswordResetToken,
} from '../utils/jwt.js';
import { blacklistToken } from '../utils/tokenBlacklist.js';
import { createAuditLog } from '../services/auditLog.service.js';
import { toPublicUser } from '../utils/userMapper.js';

function buildTokenPayload(user) {
  return {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
    department: user.department || '',
    name: user.name,
    popId: user.popId || null,
    employeeId: user.employeeId || null,
    designation: user.designation || null,
    phone: user.phone || null,
  };
}

export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const user = await findUserByIdentifier(identifier);
  if (!user || !(await comparePassword(password, user.password))) {
    throw new AppError('Invalid identifier or password', 401, ERROR_CODES.INVALID_CREDENTIALS);
  }
  if (user.status !== 'ACTIVE') {
    throw new AppError(
      'Your account has been deactivated. Please contact administrator.',
      403,
      ERROR_CODES.ACCOUNT_INACTIVE
    );
  }

  user.lastLogin = new Date();
  await user.save();

  const payload = buildTokenPayload(user);
  const { token, jti } = signAccessToken(payload);
  const { token: refreshToken } = signRefreshToken(user._id.toString());

  return success(
    res,
    {
      token,
      refreshToken,
      user: toPublicUser(user),
    },
    'Login successful',
    200
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, ERROR_CODES.INVALID_REFRESH);
  }
  if (decoded.type !== 'refresh') {
    throw new AppError('Invalid refresh token', 401, ERROR_CODES.INVALID_REFRESH);
  }

  const user = await User.findById(decoded.userId);
  if (!user || user.status !== 'ACTIVE') {
    throw new AppError('Invalid refresh token', 401, ERROR_CODES.INVALID_REFRESH);
  }

  const payload = buildTokenPayload(user);
  const { token } = signAccessToken(payload);
  const { token: newRefresh } = signRefreshToken(user._id.toString());

  return success(res, { token, refreshToken: newRefresh }, undefined, 200);
});

export const logout = asyncHandler(async (req, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const tok = header.slice(7);
      const decoded = jwt.verify(tok, process.env.JWT_SECRET);
      if (decoded.jti) blacklistToken(decoded.jti);
    } catch {
      /* ignore */
    }
  }
  return success(res, null, 'Logged out successfully', 200);
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  return success(res, toPublicUser(user), undefined, 200);
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.userId).select('+password');
  if (!user || !(await comparePassword(currentPassword, user.password))) {
    throw new AppError('Current password is incorrect', 400, ERROR_CODES.BAD_REQUEST);
  }
  user.password = await hashPassword(newPassword);
  await user.save();

  await createAuditLog({
    userId: user._id,
    userName: user.name,
    userRole: user.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'USER',
    entityId: user._id,
    description: 'User changed their password',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(res, null, 'Password changed successfully', 200);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { identifier } = req.body;
  const user = await findUserByIdentifier(identifier);
  if (user && user.status === 'ACTIVE') {
    const resetToken = signPasswordResetToken(user._id.toString());
    if (process.env.NODE_ENV !== 'production') {
      console.info('[dev] password reset token for', identifier, ':', resetToken);
    }
  }
  return success(
    res,
    null,
    'Password reset instructions sent to your email',
    200
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  let decoded;
  try {
    decoded = verifyPasswordResetToken(resetToken);
  } catch {
    throw new AppError('Invalid or expired reset token', 400, ERROR_CODES.INVALID_TOKEN);
  }
  const user = await User.findById(decoded.userId);
  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }
  user.password = await hashPassword(newPassword);
  await user.save();

  return success(
    res,
    null,
    'Password reset successful. Please login with your new password.',
    200
  );
});
