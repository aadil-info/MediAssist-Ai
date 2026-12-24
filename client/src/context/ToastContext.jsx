import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { ToastContext } from './toastContextObject'

const DEFAULT_DURATION_MS = 3500
const EXIT_ANIMATION_MS = 220
const MAX_VISIBLE_TOASTS = 4

function generateToastId() {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

/**
 * Global toast notification provider with duplicate suppression, smooth slide-in/fade-out,
 * manual dismissal, and auto-dismiss (3.5s default).
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const clearTimer = useCallback((key) => {
    const existing = timersRef.current.get(key)
    if (existing) {
      window.clearTimeout(existing)
      timersRef.current.delete(key)
    }
  }, [])

  const removeToast = useCallback(
    (id) => {
      clearTimer(`auto-${id}`)
      clearTimer(`exit-${id}`)
      setToasts((prev) => prev.filter((item) => item.id !== id))
    },
    [clearTimer]
  )

  const dismissToast = useCallback(
    (id) => {
      clearTimer(`auto-${id}`)
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isExiting: true } : item))
      )

      if (!timersRef.current.has(`exit-${id}`)) {
        const exitTimer = window.setTimeout(() => {
          removeToast(id)
        }, EXIT_ANIMATION_MS)
        timersRef.current.set(`exit-${id}`, exitTimer)
      }
    },
    [clearTimer, removeToast]
  )

  const showToast = useCallback(
    ({ id, type = 'neutral', title, message, duration = DEFAULT_DURATION_MS }) => {
      const toastId = id || generateToastId()

      setToasts((prev) => {
        // Prevent duplicate active toasts with the same id or exact title+message
        const hasDuplicate = prev.some(
          (item) =>
            !item.isExiting &&
            (item.id === toastId ||
              (item.title === title && item.message === message))
        )
        if (hasDuplicate) {
          return prev
        }

        const nextToast = {
          id: toastId,
          type,
          title,
          message,
          duration,
          isExiting: false,
        }

        const trimmed = prev.slice(-(MAX_VISIBLE_TOASTS - 1))
        return [...trimmed, nextToast]
      })

      if (duration > 0) {
        clearTimer(`auto-${toastId}`)
        clearTimer(`exit-${toastId}`)
        const autoTimer = window.setTimeout(() => {
          dismissToast(toastId)
        }, duration)
        timersRef.current.set(`auto-${toastId}`, autoTimer)
      }

      return toastId
    },
    [clearTimer, dismissToast]
  )

  const clearToasts = useCallback(() => {
    for (const timer of timersRef.current.values()) {
      window.clearTimeout(timer)
    }
    timersRef.current.clear()
    setToasts([])
  }, [])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer)
      }
      timers.clear()
    }
  }, [])

  const value = useMemo(
    () => ({ showToast, dismissToast, clearToasts }),
    [showToast, dismissToast, clearToasts]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  )
}
