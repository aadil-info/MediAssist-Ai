import { apiClient } from '@/services/apiClient'

/**
 * Registers a new patient or doctor account via POST /api/auth/register.
 */
export async function registerRequest({ name, email, password, role }) {
  const response = await apiClient.post('/auth/register', {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
  })
  return response.data
}

/**
 * Authenticates an existing user via POST /api/auth/login.
 */
export async function loginRequest({ email, password }) {
  const response = await apiClient.post('/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  })
  return response.data
}

/**
 * Validates the active session and fetches minimal user profile via GET /api/auth/me.
 */
export async function fetchCurrentUserRequest() {
  const response = await apiClient.get('/auth/me')
  return response.data
}
