import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) {
    return req.cookies[env.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please sign in again.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401, 'USER_NOT_FOUND');
  }

  req.user = user;
  next();
});

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

function timingSafeMatch(provided, expected) {
  if (!provided || !expected) return false;
  const bufA = Buffer.from(String(provided));
  const bufB = Buffer.from(String(expected));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Allows event ingestion either via a valid ingestion API key header
 * (`x-ingestion-key`) OR via an authenticated Admin/Engineer user session.
 */
export const authenticateIngest = asyncHandler(async (req, _res, next) => {
  const apiKey = req.headers['x-ingestion-key'];
  if (apiKey && env.eventIngestKey) {
    if (!timingSafeMatch(apiKey, env.eventIngestKey)) {
      throw new AppError('Invalid event ingestion API key.', 401, 'INVALID_INGEST_KEY');
    }
    req.ingestAuthMode = 'api-key';
    req.user = null;
    return next();
  }

  const token = extractToken(req);
  if (!token) {
    throw new AppError(
      'Event ingestion requires authentication or a valid x-ingestion-key header.',
      401,
      'UNAUTHORIZED'
    );
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please sign in again.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401, 'USER_NOT_FOUND');
  }
  if (!['Admin', 'Engineer'].includes(user.role)) {
    throw new AppError(
      'Viewers cannot ingest events. Required role: Admin or Engineer.',
      403,
      'FORBIDDEN'
    );
  }

  req.ingestAuthMode = 'session';
  req.user = user;
  return next();
});
