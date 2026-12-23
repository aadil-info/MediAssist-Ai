import { apiClient } from '@/services/apiClient'

const AI_MESSAGE_TIMEOUT_MS = 35000

/**
 * Creates a new saved conversation after explicit user consent.
 */
export async function createConversationRequest({ title, consent = true } = {}) {
  const payload = { consent: Boolean(consent) }
  if (title && title.trim()) {
    payload.title = title.trim()
  }
  const response = await apiClient.post('/conversations', payload)
  return response.data
}

/**
 * Lists paginated conversation metadata for the authenticated user.
 */
export async function listConversationsRequest({
  page = 1,
  limit = 20,
  search = '',
} = {}) {
  const params = { page, limit }
  if (search.trim()) {
    params.search = search.trim()
  }
  const response = await apiClient.get('/conversations', { params })
  return response.data
}

/**
 * Fetches a single saved conversation including its message history.
 */
export async function getConversationRequest(id) {
  const response = await apiClient.get(`/conversations/${id}`)
  return response.data
}

/**
 * Renames an existing conversation.
 */
export async function renameConversationRequest(id, title) {
  const response = await apiClient.patch(`/conversations/${id}`, {
    title: title.trim(),
  })
  return response.data
}

/**
 * Permanently deletes a conversation and all of its messages.
 */
export async function deleteConversationRequest(id) {
  const response = await apiClient.delete(`/conversations/${id}`)
  return response.data
}

/**
 * Appends a user message to a saved conversation and receives the Gemini reply.
 */
export async function sendConversationMessageRequest(id, content) {
  const response = await apiClient.post(
    `/conversations/${id}/messages`,
    { content: content.trim() },
    { timeout: AI_MESSAGE_TIMEOUT_MS }
  )
  return response.data
}
