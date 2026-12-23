import { apiClient } from '@/services/apiClient'

export async function listNotificationsRequest({
  page = 1,
  limit = 20,
  unreadOnly = false,
} = {}) {
  const params = { page, limit }
  if (unreadOnly) params.unreadOnly = true
  const response = await apiClient.get('/notifications', { params })
  return response.data
}

export async function markNotificationReadRequest(id) {
  const response = await apiClient.patch(`/notifications/${id}/read`)
  return response.data
}

export async function markAllNotificationsReadRequest() {
  const response = await apiClient.patch('/notifications/read-all')
  return response.data
}

export async function deleteNotificationRequest(id) {
  const response = await apiClient.delete(`/notifications/${id}`)
  return response.data
}
