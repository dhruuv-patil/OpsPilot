import { AppError } from '../utils/AppError.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasUnsafeKey(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some(hasUnsafeKey);
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) {
      return true;
    }
    if (hasUnsafeKey(value[key])) {
      return true;
    }
  }
  return false;
}

/**
 * Prevents MongoDB operator injection ($gt, $where, etc.) and prototype pollution.
 */
export function sanitizeRequest(req, _res, next) {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return next(
      new AppError('Request contains disallowed query or payload keys.', 400, 'UNSAFE_INPUT')
    );
  }
  return next();
}
