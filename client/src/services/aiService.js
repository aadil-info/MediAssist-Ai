import { apiClient } from '@/services/apiClient'

export const AI_CHAT_LIMITS = Object.freeze({
  MAX_MESSAGES: 20,
  MAX_MESSAGE_LENGTH: 2000,
})

const AI_REQUEST_TIMEOUT_MS = 35000

/**
 * Sends controlled conversation history to POST /api/ai/chat using the shared
 * Axios client (automatically attaches the Bearer JWT and handles 401 expiry).
 *
 * Strips client-only metadata so only { role, content } pairs are transmitted.
 *
 * @param {Array<{ role: 'user' | 'assistant', content: string }>} messages
 */
export async function sendAiChatRequest(messages) {
  const payloadMessages = messages
    .slice(-AI_CHAT_LIMITS.MAX_MESSAGES)
    .map(({ role, content }) => ({ role, content }))

  const response = await apiClient.post(
    '/ai/chat',
    { messages: payloadMessages },
    { timeout: AI_REQUEST_TIMEOUT_MS }
  )

  return response.data
}
