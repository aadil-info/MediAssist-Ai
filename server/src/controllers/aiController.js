import { generateHealthAssistantReply } from '../services/aiService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateAiChatInput } from '../utils/validators.js'

/**
 * POST /api/ai/chat
 * Protected endpoint validating controlled conversation messages and returning
 * a structured educational response from the AI service.
 * Chat contents are not persisted or logged.
 */
export const chatWithAssistant = asyncHandler(async (req, res) => {
  const sanitizedMessages = validateAiChatInput(req.body)
  const result = await generateHealthAssistantReply(sanitizedMessages)

  res.status(200).json({
    success: true,
    message: 'AI response generated successfully',
    data: result,
  })
})
