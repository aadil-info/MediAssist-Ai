import { Router } from 'express'
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from '../controllers/auth.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'

const authRouter = Router()

// Brute-force and automated signup protection on auth endpoints
const registerLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 10,
  message: 'Too many registration attempts. Please try again later.',
})

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 15,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
})

authRouter.post('/register', registerLimiter, registerUser)
authRouter.post('/login', loginLimiter, loginUser)
authRouter.get('/me', authenticate, getCurrentUser)

export default authRouter
