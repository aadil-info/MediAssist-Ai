import { useContext } from 'react'
import { AppContext } from '@/context/appContextObject'

/**
 * Accesses global application metadata and future session state from AppContext.
 */
export function useAppContext() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useAppContext must be used inside an <AppProvider>.')
  }
  return context
}
