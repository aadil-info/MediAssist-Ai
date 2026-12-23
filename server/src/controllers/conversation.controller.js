import mongoose from 'mongoose'
import Conversation, { CONVERSATION_LIMITS } from '../models/conversation.model.js'
import { generateHealthAssistantReply } from '../services/aiService.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import {
  parseConversationListQuery,
  validateConversationMessageInput,
  validateCreateConversationInput,
  validateObjectId,
  validateRenameConversationInput,
} from '../utils/validators.js'

const buildAutoTitle = (content) => {
  const singleLine = content.replace(/\s+/g, ' ').trim()
  if (singleLine.length <= 60) return singleLine
  return `${singleLine.slice(0, 57).trimEnd()}...`
}

const toConversationSummary = (doc) => ({
  id: doc.id ?? doc._id,
  title: doc.title,
  messageCount: Array.isArray(doc.messages)
    ? doc.messages.length
    : (doc.messageCount ?? 0),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
})

/**
 * POST /api/conversations
 * Creates a new conversation owned by the authenticated user.
 * Requires explicit consent: true and enforces per-user storage limits.
 */
export const createConversation = asyncHandler(async (req, res) => {
  const { title } = validateCreateConversationInput(req.body)
  const userId = req.auth.userId

  const existingCount = await Conversation.countDocuments({ userId })
  if (existingCount >= CONVERSATION_LIMITS.MAX_CONVERSATIONS_PER_USER) {
    throw new ApiError(
      400,
      `Storage limit reached (${CONVERSATION_LIMITS.MAX_CONVERSATIONS_PER_USER} conversations). Please delete older conversations to start a new saved chat.`
    )
  }

  const conversation = await Conversation.create({
    userId,
    title,
    consentGrantedAt: new Date(),
    messages: [],
  })

  res.status(201).json({
    success: true,
    message: 'Conversation created successfully',
    data: {
      conversation: toConversationSummary(conversation),
    },
  })
})

/**
 * GET /api/conversations?page=1&limit=20&search=...
 * Returns paginated conversation metadata strictly for the authenticated user.
 * Excludes message bodies from list responses to limit unnecessary data exposure.
 */
export const listConversations = asyncHandler(async (req, res) => {
  const { page, limit, skip, searchRegex } = parseConversationListQuery(req.query)
  const match = {
    userId: new mongoose.Types.ObjectId(req.auth.userId),
  }

  if (searchRegex) {
    match.title = searchRegex
  }

  const [total, items] = await Promise.all([
    Conversation.countDocuments(match),
    Conversation.aggregate([
      { $match: match },
      { $sort: { updatedAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          id: '$_id',
          title: 1,
          messageCount: { $size: '$messages' },
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ]),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      conversations: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  })
})

/**
 * GET /api/conversations/:id
 * Fetches a single conversation with its message history only if owned by the authenticated user.
 */
export const getConversationById = asyncHandler(async (req, res) => {
  const conversationId = validateObjectId(req.params.id, 'conversation ID')

  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId: req.auth.userId,
  })

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }

  res.status(200).json({
    success: true,
    data: {
      conversation: conversation.toJSON(),
    },
  })
})

/**
 * PATCH /api/conversations/:id
 * Renames a conversation owned by the authenticated user.
 */
export const renameConversation = asyncHandler(async (req, res) => {
  const conversationId = validateObjectId(req.params.id, 'conversation ID')
  const { title } = validateRenameConversationInput(req.body)

  const conversation = await Conversation.findOneAndUpdate(
    { _id: conversationId, userId: req.auth.userId },
    { $set: { title } },
    { new: true, runValidators: true }
  )

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }

  res.status(200).json({
    success: true,
    message: 'Conversation renamed successfully',
    data: {
      conversation: toConversationSummary(conversation),
    },
  })
})

/**
 * DELETE /api/conversations/:id
 * Permanently deletes a conversation and all embedded messages owned by the authenticated user.
 */
export const deleteConversation = asyncHandler(async (req, res) => {
  const conversationId = validateObjectId(req.params.id, 'conversation ID')

  const deleted = await Conversation.findOneAndDelete({
    _id: conversationId,
    userId: req.auth.userId,
  })

  if (!deleted) {
    throw new ApiError(404, 'Conversation not found')
  }

  res.status(200).json({
    success: true,
    message: 'Conversation deleted permanently',
    data: {
      id: conversationId,
    },
  })
})

/**
 * POST /api/conversations/:id/messages
 * Appends a user message, invokes the existing Gemini service using a bounded window
 * of recent messages for context, persists both messages only after AI success,
 * and returns structured JSON. Never logs sensitive chat content.
 */
export const sendConversationMessage = asyncHandler(async (req, res) => {
  const conversationId = validateObjectId(req.params.id, 'conversation ID')
  const { content } = validateConversationMessageInput(req.body)

  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId: req.auth.userId,
  })

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }

  if (
    conversation.messages.length + 2 >
    CONVERSATION_LIMITS.MAX_MESSAGES_PER_CONVERSATION
  ) {
    throw new ApiError(
      400,
      `This conversation has reached the maximum limit of ${CONVERSATION_LIMITS.MAX_MESSAGES_PER_CONVERSATION} messages. Please start a new chat.`
    )
  }

  // Send only the most recent bounded context window + the new user prompt to Gemini
  const recentHistory = conversation.messages
    .slice(-(CONVERSATION_LIMITS.CONTEXT_MESSAGE_LIMIT - 1))
    .map((msg) => ({ role: msg.role, content: msg.content }))

  const contextMessages = [...recentHistory, { role: 'user', content }]

  const aiResult = await generateHealthAssistantReply(contextMessages)

  const userMessage = {
    role: 'user',
    content,
    timestamp: new Date(),
  }

  const assistantMessage = {
    role: 'assistant',
    content: aiResult.reply,
    timestamp: new Date(aiResult.generatedAt),
  }

  // Auto-generate a concise title from the first user prompt if still default
  if (
    conversation.messages.length === 0 &&
    conversation.title === 'New Conversation'
  ) {
    conversation.title = buildAutoTitle(content)
  }

  conversation.messages.push(userMessage, assistantMessage)
  await conversation.save()

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: {
      conversation: toConversationSummary(conversation),
      userMessage,
      assistantMessage,
      model: aiResult.model,
      disclaimer: aiResult.disclaimer,
      isEmergencyGuidance: aiResult.isEmergencyGuidance,
    },
  })
})
