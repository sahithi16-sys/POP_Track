import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/index.js';
import { isTokenBlacklisted } from '../utils/tokenBlacklist.js';
import User from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('Missing or invalid Authorization header', 401, ERROR_CODES.UNAUTHORIZED);
    }
    const token = header.slice(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      if (e.name === 'TokenExpiredError') {
        throw new AppError('Token expired', 401, ERROR_CODES.TOKEN_EXPIRED);
      }
      throw new AppError('Invalid token', 401, ERROR_CODES.INVALID_TOKEN);
    }

    if (decoded.type !== 'access') {
      throw new AppError('Invalid token type', 401, ERROR_CODES.INVALID_TOKEN);
    }

    if (isTokenBlacklisted(decoded.jti)) {
      throw new AppError('Token has been revoked', 401, ERROR_CODES.INVALID_TOKEN);
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AppError('User not found', 401, ERROR_CODES.UNAUTHORIZED);
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError(
        'Your account has been deactivated. Please contact administrator.',
        403,
        ERROR_CODES.ACCOUNT_INACTIVE
      );
    }

    req.user = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      department: user.department,
      name: user.name,
      popId: user.popId,
      employeeId: user.employeeId,
      designation: user.designation,
      phone: user.phone,
      tokenJti: decoded.jti,
    };

    req.token = token;
    next();
  } catch (e) {
    next(e);
  }
}

/** @param {string[]} roles - allowed roles */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Unauthorized', 401, ERROR_CODES.UNAUTHORIZED));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('Insufficient permissions', 403, ERROR_CODES.FORBIDDEN)
      );
    }
    next();
  };
}
