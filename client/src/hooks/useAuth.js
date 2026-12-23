import { useContext } from 'react'
import { AuthContext } from '@/context/authContextObject'

/**
 * Accesses authentication state and actions (login, register, logout) from AuthContext.
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>.')
  }
  return context
}
