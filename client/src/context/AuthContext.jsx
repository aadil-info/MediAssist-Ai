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

/**
 * Manages authentication state, session restoration via GET /api/auth/me,
 * login/register actions, logout, and automatic expired-session cleanup.
 * Only the JWT token is persisted in sessionStorage; user profile stays in memory.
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
        setUser(result?.data?.user || null)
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

    if (!nextToken || !nextUser) {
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

    if (!nextToken || !nextUser) {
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
