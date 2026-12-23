import { ApiError } from '../utils/ApiError.js'

/**
 * Lightweight in-memory rate limiter factory for protecting high-cost endpoints.
 * Uses authenticated user ID when available, falling back to client IP.
 * Suitable for single-instance deployments; replace with a shared store (e.g., Redis) for multi-instance scaling.
 */
export const createRateLimiter = ({
  windowMs = 60_000,
  maxRequests = 15,
  message = 'Too many requests. Please wait a moment and try again.',
} = {}) => {
  const buckets = new Map()
  let lastCleanup = Date.now()

  const pruneExpired = (now) => {
    if (now - lastCleanup < windowMs) return
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(key)
      }
    }
    lastCleanup = now
  }

  return (req, res, next) => {
    const now = Date.now()
    pruneExpired(now)

    const identifier = req.auth?.userId
      ? `user:${req.auth.userId}`
      : `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`

    let entry = buckets.get(identifier)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      buckets.set(identifier, entry)
    }

    entry.count += 1

    const remaining = Math.max(0, maxRequests - entry.count)
    res.set('X-RateLimit-Limit', String(maxRequests))
    res.set('X-RateLimit-Remaining', String(remaining))

    if (entry.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      res.set('Retry-After', String(retryAfterSeconds))

      const err = new ApiError(429, message)
      err.errorCode = 'APP_RATE_LIMITED'
      err.retryAfterSeconds = retryAfterSeconds
      return next(err)
    }

    return next()
  }
}
