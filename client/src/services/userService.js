import { apiClient } from '@/services/apiClient'

export const MAX_AVATAR_SIZE_MB = 5
export const MAX_AVATAR_SIZE_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024
export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

export async function getMyProfileRequest() {
  const response = await apiClient.get('/users/me')
  return response.data
}

export async function updateMyProfileRequest(payload) {
  const response = await apiClient.patch('/users/me', payload)
  return response.data
}

export async function uploadMyAvatarRequest(file, onUploadProgress) {
  const formData = new FormData()
  formData.append('avatar', file)

  const response = await apiClient.post('/users/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
    onUploadProgress: (progressEvent) => {
      if (!onUploadProgress || !progressEvent.total) return
      const percent = Math.min(
        100,
        Math.round((progressEvent.loaded * 100) / progressEvent.total)
      )
      onUploadProgress(percent)
    },
  })

  return response.data
}

export async function deleteMyAvatarRequest() {
  const response = await apiClient.delete('/users/me/avatar')
  return response.data
}
