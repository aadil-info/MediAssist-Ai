import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ApiError } from './ApiError.js'

const JWT_ALGORITHM = 'HS256'

const assertJwtSecret = () => {
  if (!env.JWT_SECRET) {
    throw new ApiError(500, 'Authentication configuration is missing')
  }
}

/**
 * Generates a signed HS256 JWT containing only minimal non-sensitive claims.
 *
 * @param {{ _id: unknown, role: string }} user
 * @returns {string}
 */
export const signAccessToken = (user) => {
  assertJwtSecret()

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: env.JWT_EXPIRES_IN,
    }
  )
}

/**
 * Verifies an HS256 JWT access token with explicit algorithm pinning
 * to protect against algorithm-confusion attacks.
 *
 * @param {string} token
 * @returns {import('jsonwebtoken').JwtPayload}
 */
export const verifyAccessToken = (token) => {
  assertJwtSecret()

  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
  })
}
