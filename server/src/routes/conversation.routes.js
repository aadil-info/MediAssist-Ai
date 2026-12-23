import { Router } from 'express'
import {
  createConversation,
  deleteConversation,
  getConversationById,
  listConversations,
  renameConversation,
  sendConversationMessage,
} from '../controllers/conversation.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'

const conversationRouter = Router()

// Rate limit message sends per authenticated user to match /api/ai/chat protection
const messageRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  message: 'You have sent too many AI messages. Please wait a minute and try again.',
})

// All conversation endpoints require a valid JWT
conversationRouter.use(authenticate)

conversationRouter.post('/', createConversation)
conversationRouter.get('/', listConversations)
conversationRouter.get('/:id', getConversationById)
conversationRouter.patch('/:id', renameConversation)
conversationRouter.delete('/:id', deleteConversation)
conversationRouter.post('/:id/messages', messageRateLimiter, sendConversationMessage)

export default conversationRouter
