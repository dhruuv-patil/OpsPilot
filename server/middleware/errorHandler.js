import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || null;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Database validation failed.';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier for ${err.path}.`;
    details = null;
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const fields = Object.keys(err.keyValue || {});
    message = fields.length
      ? `A record with that ${fields.join(', ')} already exists.`
      : 'A duplicate record already exists.';
    details = null;
  }

  // Invalid JSON syntax body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON payload.';
    details = null;
  }

  // Avoid leaking internal error details in production for unexpected errors
  if (statusCode >= 500 && env.isProduction) {
    message = 'An internal server error occurred.';
    details = null;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[ServerError]', err);
  }

  const body = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  if (!env.isProduction && statusCode >= 500 && env.nodeEnv !== 'test' && err.stack) {
    body.error.stack = err.stack;
  }

  res.status(statusCode).json(body);
}
