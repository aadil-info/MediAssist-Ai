import { env } from '../config/env.js'

/**
 * Centralized Express error-handling middleware.
 * Normalizes known errors (JSON syntax, CORS, Mongoose, ApiError) into a consistent JSON shape.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let errors = Array.isArray(err.errors) ? err.errors : []

  // Handle malformed JSON request bodies and oversized payloads
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    statusCode = 413
    message = 'Request payload is too large'
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400
    message = 'Invalid JSON payload'
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400
    message = 'Validation failed'
    errors = Object.values(err.errors).map((item) => item.message)
  }

  // Handle MongoDB duplicate key errors (e.g., unique email race condition)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field'
    statusCode = 409
    message = `An account with this ${duplicateField} already exists`
  }

  // Handle JWT verification errors if forwarded directly
  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Authentication token has expired'
  } else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    statusCode = 401
    message = 'Invalid authentication token'
  }

  // Handle invalid MongoDB ObjectId casts
  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid value for field: ${err.path}`
  }

  // Hide internal error details in production for unexpected 5xx failures
  if (statusCode >= 500 && env.IS_PRODUCTION && !err.isOperational) {
    message = 'Internal server error'
    errors = []
  }

  if (statusCode >= 500) {
    console.error(`[ERROR] ${err.name || 'Error'}: ${err.message}`)
  }

  const payload = {
    success: false,
    message,
  }

  if (err.isOperational && err.errorCode) {
    payload.code = err.errorCode
  }

  if (err.isOperational && err.retryAfterSeconds) {
    res.set('Retry-After', String(err.retryAfterSeconds))
  }

  if (errors.length > 0) {
    payload.errors = errors
  }

  if (!env.IS_PRODUCTION && err.stack) {
    payload.stack = err.stack
  }

  res.status(statusCode).json(payload)
}
