import User from '../models/user.model.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { verifyAccessToken } from '../utils/jwt.js'

const extractBearerToken = (authHeader) => {
  if (!authHeader || typeof authHeader !== 'string') {
    return null
  }

  const parts = authHeader.trim().split(/\s+/)
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
    return null
  }

  return parts[1]
}

/**
 * Verifies the Bearer JWT from the Authorization header, loads the active user
 * (without password hash), and attaches it to req.user and req.auth.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization)

  if (!token) {
    throw new ApiError(401, 'Authentication token is required')
  }

  let decoded
  try {
    decoded = verifyAccessToken(token)
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Authentication token has expired')
    }
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      throw new ApiError(401, 'Invalid authentication token')
    }
    throw error
  }

  if (!decoded?.sub) {
    throw new ApiError(401, 'Invalid authentication token')
  }

  const user = await User.findById(decoded.sub)

  if (!user) {
    throw new ApiError(401, 'User account no longer exists')
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact support.')
  }

  req.user = user
  req.auth = {
    userId: String(user._id),
    role: user.role,
  }

  next()
})

/**
 * Role-based authorization middleware factory.
 * Use after `authenticate` to restrict routes to specific roles.
 *
 * @param {...string} allowedRoles
 * @returns {import('express').RequestHandler}
 */
export const authorize =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'))
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to access this resource')
      )
    }

    return next()
  }
