import { useContext } from 'react'
import { ToastContext } from '@/context/toastContextObject'

/**
 * Accesses global toast notification actions (showToast, dismissToast, clearToasts).
 */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used inside a <ToastProvider>.')
  }
  return context
}
