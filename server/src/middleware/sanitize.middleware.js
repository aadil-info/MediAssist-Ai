import { ApiError } from '../utils/ApiError.js'

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const isUnsafeKey = (key) =>
  FORBIDDEN_KEYS.has(key) ||
  key.startsWith('$') ||
  key.includes('.') ||
  /\[\s*\$/.test(key)

const hasUnsafeKeyDeep = (value, depth = 0) => {
  if (!value || typeof value !== 'object' || depth > 8) {
    return false
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeyDeep(item, depth + 1))
  }

  for (const key of Object.keys(value)) {
    if (isUnsafeKey(key)) {
      return true
    }
    if (hasUnsafeKeyDeep(value[key], depth + 1)) {
      return true
    }
  }

  return false
}

const stripUnsafeKeysDeep = (value, depth = 0) => {
  if (!value || typeof value !== 'object' || depth > 8) {
    return value
  }

  if (Array.isArray(value)) {
    return value.map((item) => stripUnsafeKeysDeep(item, depth + 1))
  }

  const cleaned = {}
  for (const [key, val] of Object.entries(value)) {
    if (isUnsafeKey(key)) continue
    cleaned[key] = stripUnsafeKeysDeep(val, depth + 1)
  }
  return cleaned
}

/**
 * Express 5-compatible NoSQL injection & prototype-pollution protection middleware.
 * Rejects dangerous $-prefixed / dotted / prototype keys in req.query (read-only in Express 5)
 * and strips them cleanly from req.body and req.params.
 */
export const sanitizeRequest = (req, _res, next) => {
  if (hasUnsafeKeyDeep(req.query)) {
    return next(new ApiError(400, 'Invalid query parameters'))
  }

  if (hasUnsafeKeyDeep(req.params)) {
    return next(new ApiError(400, 'Invalid route parameters'))
  }

  if (req.body && typeof req.body === 'object') {
    if (hasUnsafeKeyDeep(req.body)) {
      req.body = stripUnsafeKeysDeep(req.body)
    }
  }

  return next()
}
