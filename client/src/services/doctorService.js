import { apiClient } from '@/services/apiClient'

export async function listDoctorsRequest({
  search = '',
  specialization = '',
  verified = '',
  page = 1,
  limit = 12,
} = {}) {
  const params = { page, limit }
  if (search.trim()) params.search = search.trim()
  if (specialization.trim()) params.specialization = specialization.trim()
  if (verified === 'true' || verified === 'false') params.verified = verified

  const response = await apiClient.get('/doctors', { params })
  return response.data
}

export async function listSpecializationsRequest() {
  const response = await apiClient.get('/doctors/specializations')
  return response.data
}

export async function getDoctorByIdRequest(doctorId) {
  const response = await apiClient.get(`/doctors/${doctorId}`)
  return response.data
}

export async function getDoctorSlotsRequest(doctorId, date) {
  const response = await apiClient.get(`/doctors/${doctorId}/slots`, {
    params: { date },
  })
  return response.data
}

export async function getMyDoctorProfileRequest() {
  const response = await apiClient.get('/doctors/me/profile')
  return response.data
}

export async function createDoctorProfileRequest(payload) {
  const response = await apiClient.post('/doctors/profile', payload)
  return response.data
}

export async function updateDoctorProfileRequest(payload) {
  const response = await apiClient.patch('/doctors/profile', payload)
  return response.data
}

export async function updateDoctorAvailabilityRequest(availability) {
  const response = await apiClient.put('/doctors/availability', { availability })
  return response.data
}
