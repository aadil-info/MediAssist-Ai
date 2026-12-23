import { useMemo } from 'react'
import { APP_CONFIG } from '@/utils/constants'
import { AppContext } from './appContextObject'

/**
 * Application-level context provider prepared for future authentication state,
 * active clinic selection, and notification preferences.
 * No authentication logic is implemented yet.
 */
export function AppProvider({ children }) {
  const value = useMemo(
    () => ({
      appName: APP_CONFIG.name,
      isBackendConnected: false,
      user: null,
    }),
    []
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
