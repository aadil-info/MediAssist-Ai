import { Router } from 'express'
import { chatWithAssistant } from '../controllers/aiController.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'

const aiRouter = Router()

// Limit AI chat requests per authenticated user to prevent abuse and cost spikes
const aiChatLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  message: 'You have sent too many AI messages. Please wait a minute and try again.',
})

// Require a valid JWT and enforce per-user rate limit on AI Health Assistant endpoints
aiRouter.post('/chat', authenticate, aiChatLimiter, chatWithAssistant)

export default aiRouter
