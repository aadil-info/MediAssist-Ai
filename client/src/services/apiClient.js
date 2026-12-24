import axios from 'axios'
import { getStoredToken } from '@/utils/tokenStorage'

/**
 * Normalizes VITE_API_URL so values like "https://example.com" and
 * "https://example.com/api" both resolve cleanly to "<origin>/api".
 * Falls back to http://localhost:5000 only in local Vite development.
 */
function resolveApiBaseUrl() {
  const configuredUrl = (import.meta.env.VITE_API_URL || '').trim()
  const rawUrl = configuredUrl || (import.meta.env.DEV ? 'http://localhost:5000' : '')

  if (!rawUrl) {
    console.error(
      'Missing VITE_API_URL environment variable. Set it in your deployment settings (for example, Vercel) and redeploy.'
    )
    return '/api'
  }

  const withoutTrailingSlash = rawUrl.replace(/\/+$/, '')

  if (withoutTrailingSlash.endsWith('/api')) {
    return withoutTrailingSlash
  }

  return `${withoutTrailingSlash}/api`
}

export const API_BASE_URL = resolveApiBaseUrl()

let unauthorizedHandler = null

/**
 * Registers a callback invoked when an authenticated request fails with HTTP 401
 * (expired or invalid session token).
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken()
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization)
    const isAuthAttempt =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register')

    if (status === 401 && hadAuthHeader && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler(error.response?.data?.message)
    }

    return Promise.reject(error)
  }
)

/**
 * Extracts a clear, user-facing error message and optional validation list
 * from an Axios error object.
 */
export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data

    if (data?.message) {
      const details = Array.isArray(data.errors) ? data.errors : []
      return {
        message: data.message,
        details,
        status: error.response?.status || null,
        code: data.code || null,
      }
    }

    if (error.code === 'ECONNABORTED') {
      return {
        message: 'The request timed out. Please check your connection and try again.',
        details: [],
        status: null,
      }
    }

    if (!error.response) {
      return {
        message: 'Unable to reach the server. Please make sure the backend is running.',
        details: [],
        status: null,
      }
    }
  }

  return {
    message: error?.message || fallbackMessage,
    details: [],
    status: null,
  }
}
