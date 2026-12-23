import { apiClient } from '@/services/apiClient'

export async function getAdminDashboardRequest() {
  const response = await apiClient.get('/admin/dashboard')
  return response.data
}

export async function listAdminUsersRequest({
  search = '',
  role = '',
  isActive = '',
  page = 1,
  limit = 20,
} = {}) {
  const params = { page, limit }
  if (search.trim()) params.search = search.trim()
  if (role) params.role = role
  if (isActive === 'true' || isActive === 'false') params.isActive = isActive

  const response = await apiClient.get('/admin/users', { params })
  return response.data
}

export async function updateAdminUserStatusRequest(userId, isActive) {
  const response = await apiClient.patch(`/admin/users/${userId}/status`, {
    isActive: Boolean(isActive),
  })
  return response.data
}

export async function listAdminDoctorsRequest({
  search = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const params = { page, limit }
  if (search.trim()) params.search = search.trim()
  if (status) params.status = status

  const response = await apiClient.get('/admin/doctors', { params })
  return response.data
}

export async function updateAdminDoctorVerificationRequest(
  doctorId,
  { status, rejectionReason = '' }
) {
  const response = await apiClient.patch(`/admin/doctors/${doctorId}/verification`, {
    status,
    rejectionReason,
  })
  return response.data
}

export async function listAdminAppointmentsRequest({
  search = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const params = { page, limit }
  if (search.trim()) params.search = search.trim()
  if (status) params.status = status

  const response = await apiClient.get('/admin/appointments', { params })
  return response.data
}

export async function getAdminAnalyticsRequest({ days = 30 } = {}) {
  const response = await apiClient.get('/admin/analytics', { params: { days } })
  return response.data
}
