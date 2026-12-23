import mongoose from 'mongoose'
import { CONVERSATION_LIMITS } from '../models/conversation.model.js'
import {
  PUBLIC_REGISTRATION_ROLES,
  USER_ROLES,
} from '../models/user.model.js'
import { ApiError } from './ApiError.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_HAS_LETTER = /[A-Za-z]/
const PASSWORD_HAS_NUMBER = /\d/

export const isValidEmail = (email) =>
  typeof email === 'string' && EMAIL_REGEX.test(email.trim())

/**
 * Validates and normalizes incoming registration request data.
 * Explicitly blocks public self-registration as admin.
 */
export const validateRegistrationInput = (body) => {
  if (!body || typeof body !== 'object') {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  const errors = []
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const rawRole =
    body.role === undefined || body.role === null || body.role === ''
      ? USER_ROLES.PATIENT
      : typeof body.role === 'string'
        ? body.role.trim().toLowerCase()
        : null

  if (!name) {
    errors.push('Name is required')
  } else if (name.length < 2) {
    errors.push('Name must be at least 2 characters long')
  } else if (name.length > 100) {
    errors.push('Name cannot exceed 100 characters')
  }

  if (!email) {
    errors.push('Email is required')
  } else if (!isValidEmail(email)) {
    errors.push('Please provide a valid email address')
  }

  if (!password) {
    errors.push('Password is required')
  } else {
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    }
    if (password.length > 128) {
      errors.push('Password cannot exceed 128 characters')
    }
    if (!PASSWORD_HAS_LETTER.test(password) || !PASSWORD_HAS_NUMBER.test(password)) {
      errors.push('Password must contain at least one letter and one number')
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Validation failed', errors)
  }

  // Prevent privilege escalation via public registration
  if (rawRole === USER_ROLES.ADMIN) {
    throw new ApiError(403, 'Public registration as admin is not permitted')
  }

  if (!rawRole || !PUBLIC_REGISTRATION_ROLES.includes(rawRole)) {
    throw new ApiError(400, 'Validation failed', [
      'Role must be either patient or doctor',
    ])
  }

  return {
    name,
    email,
    password,
    role: rawRole,
  }
}

/**
 * Validates and normalizes incoming login request data.
 */
export const validateLoginInput = (body) => {
  if (!body || typeof body !== 'object') {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  const errors = []
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (!email) {
    errors.push('Email is required')
  } else if (!isValidEmail(email)) {
    errors.push('Please provide a valid email address')
  }

  if (!password) {
    errors.push('Password is required')
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Validation failed', errors)
  }

  return { email, password }
}

const ALLOWED_CHAT_ROLES = new Set(['user', 'assistant'])
export const AI_CHAT_LIMITS = Object.freeze({
  MAX_MESSAGES: 20,
  MAX_MESSAGE_LENGTH: 2000,
  MAX_TOTAL_LENGTH: 12000,
})

/**
 * Validates and normalizes conversation payloads for POST /api/ai/chat.
 * Accepts only controlled { role: 'user' | 'assistant', content: string } entries
 * to prevent client-side system prompt injection.
 */
export const validateAiChatInput = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  const { messages } = body

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ApiError(400, 'Validation failed', [
      'messages must be a non-empty array of conversation messages',
    ])
  }

  if (messages.length > AI_CHAT_LIMITS.MAX_MESSAGES) {
    throw new ApiError(400, 'Validation failed', [
      `Conversation history cannot exceed ${AI_CHAT_LIMITS.MAX_MESSAGES} messages`,
    ])
  }

  const sanitizedMessages = []
  let totalLength = 0

  for (let index = 0; index < messages.length; index += 1) {
    const entry = messages[index]

    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new ApiError(400, 'Validation failed', [
        `Message at index ${index} must be an object with role and content`,
      ])
    }

    const role = typeof entry.role === 'string' ? entry.role.trim().toLowerCase() : ''
    if (!ALLOWED_CHAT_ROLES.has(role)) {
      throw new ApiError(400, 'Validation failed', [
        `Message at index ${index} must have role "user" or "assistant"`,
      ])
    }

    if (typeof entry.content !== 'string') {
      throw new ApiError(400, 'Validation failed', [
        `Message at index ${index} content must be a string`,
      ])
    }

    const content = entry.content.trim()
    if (!content) {
      throw new ApiError(400, 'Validation failed', [
        `Message at index ${index} content cannot be empty`,
      ])
    }

    if (content.length > AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH) {
      throw new ApiError(400, 'Validation failed', [
        `Message at index ${index} exceeds maximum length of ${AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH} characters`,
      ])
    }

    totalLength += content.length
    if (totalLength > AI_CHAT_LIMITS.MAX_TOTAL_LENGTH) {
      throw new ApiError(400, 'Validation failed', [
        `Total conversation length cannot exceed ${AI_CHAT_LIMITS.MAX_TOTAL_LENGTH} characters`,
      ])
    }

    // Explicitly pick only safe fields before sending to the AI SDK
    sanitizedMessages.push({ role, content })
  }

  if (sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
    throw new ApiError(400, 'Validation failed', [
      'The most recent message must have role "user"',
    ])
  }

  return sanitizedMessages
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
export const validateObjectId = (id, label = 'ID') => {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}`)
  }
  return String(id)
}

/**
 * Validates POST /api/conversations input.
 * Requires explicit user consent (consent: true) before persisting chat history.
 */
export const validateCreateConversationInput = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  if (body.consent !== true) {
    throw new ApiError(
      400,
      'Explicit user consent is required to save conversation history'
    )
  }

  let title = 'New Conversation'
  if (body.title !== undefined && body.title !== null) {
    if (typeof body.title !== 'string') {
      throw new ApiError(400, 'Validation failed', ['Title must be a string'])
    }
    const trimmed = body.title.trim()
    if (trimmed.length > CONVERSATION_LIMITS.MAX_TITLE_LENGTH) {
      throw new ApiError(400, 'Validation failed', [
        `Title cannot exceed ${CONVERSATION_LIMITS.MAX_TITLE_LENGTH} characters`,
      ])
    }
    if (trimmed.length > 0) {
      title = trimmed
    }
  }

  return { title, consent: true }
}

/**
 * Validates PATCH /api/conversations/:id input for renaming a conversation.
 */
export const validateRenameConversationInput = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title) {
    throw new ApiError(400, 'Validation failed', ['Title is required'])
  }

  if (title.length > CONVERSATION_LIMITS.MAX_TITLE_LENGTH) {
    throw new ApiError(400, 'Validation failed', [
      `Title cannot exceed ${CONVERSATION_LIMITS.MAX_TITLE_LENGTH} characters`,
    ])
  }

  return { title }
}

/**
 * Validates POST /api/conversations/:id/messages input.
 * Reuses AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH so persisted and ephemeral chats stay consistent.
 */
export const validateConversationMessageInput = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  if (typeof body.content !== 'string') {
    throw new ApiError(400, 'Validation failed', ['Message content must be a string'])
  }

  const content = body.content.trim()
  if (!content) {
    throw new ApiError(400, 'Validation failed', ['Message content cannot be empty'])
  }

  if (content.length > AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH) {
    throw new ApiError(400, 'Validation failed', [
      `Message cannot exceed ${AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH} characters`,
    ])
  }

  return { content }
}

/**
 * Parses pagination and safe search parameters for GET /api/conversations.
 */
export const parseConversationListQuery = (query = {}) => {
  const rawPage = Number.parseInt(query.page, 10)
  const rawLimit = Number.parseInt(query.limit, 10)

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), CONVERSATION_LIMITS.MAX_PAGE_SIZE)
    : CONVERSATION_LIMITS.DEFAULT_PAGE_SIZE

  const rawSearch = typeof query.search === 'string' ? query.search.trim() : ''
  if (rawSearch.length > 100) {
    throw new ApiError(400, 'Validation failed', [
      'Search query cannot exceed 100 characters',
    ])
  }

  const searchRegex = rawSearch ? new RegExp(escapeRegex(rawSearch), 'i') : null

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    search: rawSearch,
    searchRegex,
  }
}
