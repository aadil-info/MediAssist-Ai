import { apiClient } from '@/services/apiClient'

export async function bookAppointmentRequest(payload) {
  const response = await apiClient.post('/appointments', payload)
  return response.data
}

export async function listMyAppointmentsRequest({ status = '', page = 1, limit = 20 } = {}) {
  const params = { page, limit }
  if (status) params.status = status
  const response = await apiClient.get('/appointments/my', { params })
  return response.data
}

export async function listDoctorAppointmentsRequest({
  status = '',
  date = '',
  page = 1,
  limit = 20,
} = {}) {
  const params = { page, limit }
  if (status) params.status = status
  if (date) params.date = date
  const response = await apiClient.get('/appointments/doctor', { params })
  return response.data
}

export async function cancelAppointmentRequest(id, reason = '') {
  const response = await apiClient.patch(`/appointments/${id}/cancel`, { reason })
  return response.data
}

export async function updateAppointmentStatusRequest(id, { status, notes = '', reason = '' }) {
  const response = await apiClient.patch(`/appointments/${id}/status`, {
    status,
    notes,
    reason,
  })
  return response.data
}
