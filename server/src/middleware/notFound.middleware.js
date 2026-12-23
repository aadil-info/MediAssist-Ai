import { ApiError } from '../utils/ApiError.js'

/**
 * Catch-all middleware for unmatched routes (Express 5 compatible).
 */
export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}
