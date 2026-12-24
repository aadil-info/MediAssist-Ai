import { useCallback, useEffect, useMemo, useState } from 'react'
import { extractApiError, setUnauthorizedHandler } from '@/services/apiClient'
import {
  fetchCurrentUserRequest,
  loginRequest,
  registerRequest,
} from '@/services/authService'
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '@/utils/tokenStorage'
import { AuthContext } from './authContextObject'

const VALID_ROLES = new Set(['patient', 'doctor', 'admin'])

const isValidUser = (candidate) =>
  Boolean(candidate && candidate.id && VALID_ROLES.has(candidate.role))

/**
 * Manages authentication state, session restoration via GET /api/auth/me,
 * login/register actions, logout, and automatic expired-session cleanup.
 * Only the JWT token is persisted in sessionStorage; user profile stays in memory
 * and is always verified against the backend.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()))
  const [sessionMessage, setSessionMessage] = useState('')

  const clearSession = useCallback((message = '') => {
    clearStoredToken()
    setToken(null)
    setUser(null)
    if (message) {
      setSessionMessage(message)
    }
  }, [])

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('')
  }, [])

  // Handle unexpected 401 responses on authenticated API calls globally
  useEffect(() => {
    setUnauthorizedHandler((backendMessage) => {
      clearSession(
        backendMessage || 'Your session has expired or is no longer valid. Please sign in again.'
      )
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  // Restore session from backend on initial app load if a token is present
  useEffect(() => {
    const storedToken = getStoredToken()
    if (!storedToken) {
      return undefined
    }

    let isMounted = true

    const restoreSession = async () => {
      try {
        const result = await fetchCurrentUserRequest()
        if (!isMounted) return
        const restoredUser = result?.data?.user
        if (!isValidUser(restoredUser)) {
          clearSession('Your session is no longer valid. Please sign in again.')
          return
        }
        setUser(restoredUser)
        setToken(storedToken)
      } catch (error) {
        if (!isMounted) return
        const parsed = extractApiError(error)
        const notice =
          parsed.status === 401 || parsed.status === 403
            ? parsed.message || 'Your session has expired. Please sign in again.'
            : ''
        clearSession(notice)
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [clearSession])

  const login = useCallback(async (credentials) => {
    setSessionMessage('')
    const result = await loginRequest(credentials)
    const nextToken = result?.data?.token
    const nextUser = result?.data?.user

    if (!nextToken || !isValidUser(nextUser)) {
      throw new Error('Unexpected authentication response from server.')
    }

    setStoredToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)

    return nextUser
  }, [])

  const register = useCallback(async (payload) => {
    setSessionMessage('')
    const result = await registerRequest(payload)
    const nextToken = result?.data?.token
    const nextUser = result?.data?.user

    if (!nextToken || !isValidUser(nextUser)) {
      throw new Error('Unexpected registration response from server.')
    }

    setStoredToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)

    return nextUser
  }, [])

  const logout = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
    setSessionMessage('')
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isInitializing,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      logout,
    }),
    [
      user,
      token,
      isInitializing,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      logout,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
