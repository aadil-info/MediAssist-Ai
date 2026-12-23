import User from '../models/user.model.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { signAccessToken } from '../utils/jwt.js'
import {
  validateLoginInput,
  validateRegistrationInput,
} from '../utils/validators.js'

/**
 * POST /api/auth/register
 * Creates a new patient or doctor account, hashes the password via Mongoose hook,
 * prevents duplicate emails and admin self-registration, and returns a signed JWT.
 */
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = validateRegistrationInput(req.body)

  const existingUser = await User.exists({ email })
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
  })

  const token = signAccessToken(user)

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: user.toJSON(),
      token,
    },
  })
})

/**
 * POST /api/auth/login
 * Authenticates an existing user using email and password, checks active status,
 * and returns a signed JWT without exposing password hashes.
 */
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = validateLoginInput(req.body)

  const user = await User.findOne({ email }).select('+password')
  if (!user) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const isPasswordValid = await user.comparePassword(password)
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password')
  }

  // Checked after password verification to avoid leaking account status to unauthenticated probes
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact support.')
  }

  const token = signAccessToken(user)

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      token,
    },
  })
})

/**
 * GET /api/auth/me
 * Protected route returning the currently authenticated user's profile.
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  })
})
