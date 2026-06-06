import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/index.js';

export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(422).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: err.message,
        details: err.details,
      },
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.BAD_REQUEST,
        message: 'Invalid ID format',
      },
    });
  }

  if (err.code === 11000 || err.code === '11000') {
    return res.status(409).json({
      success: false,
      error: {
        code: ERROR_CODES.DUPLICATE_USER,
        message: 'Duplicate key — resource already exists',
      },
    });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL,
      message:
        process.env.NODE_ENV === 'production'
          ? 'Internal server error'
          : err.message,
    },
  });
}
