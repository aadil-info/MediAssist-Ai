import { useEffect, useId, useRef, useState } from 'react'
import { Loader2, LogOut } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/utils/cn'

const EXIT_ANIMATION_MS = 170

/**
 * Reusable accessible Logout Confirmation Modal shared across Patient, Doctor,
 * and Admin dashboards. Never shown on automatic session expiry.
 */
export function ConfirmLogoutModal({ isOpen, onCancel, onConfirm }) {
  const titleId = useId()
  const descId = useId()

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  const [shouldRender, setShouldRender] = useState(isOpen)
  const [isClosing, setIsClosing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      setShouldRender(true)
      setIsClosing(false)
      setIsSubmitting(false)
    } else if (shouldRender) {
      setIsClosing(true)
    }
  }

  const cancelBtnRef = useRef(null)
  const confirmBtnRef = useRef(null)
  const previouslyFocusedRef = useRef(null)
  const isSubmittingRef = useRef(false)
  const exitTimerRef = useRef(null)

  useEffect(() => {
    if (exitTimerRef.current) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }

    if (isOpen) {
      previouslyFocusedRef.current = document.activeElement
      isSubmittingRef.current = false
      return undefined
    }

    if (shouldRender) {
      exitTimerRef.current = window.setTimeout(() => {
        setShouldRender(false)
        setIsClosing(false)
        if (
          previouslyFocusedRef.current &&
          typeof previouslyFocusedRef.current.focus === 'function'
        ) {
          previouslyFocusedRef.current.focus()
        }
      }, EXIT_ANIMATION_MS)
    }

    return () => {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current)
        exitTimerRef.current = null
      }
    }
  }, [isOpen, shouldRender])

  // Focus Cancel safely on open, trap Tab focus, and close on Escape
  useEffect(() => {
    if (!isOpen || !shouldRender) return undefined

    const focusTimer = window.setTimeout(() => {
      cancelBtnRef.current?.focus()
    }, 20)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmittingRef.current) {
        event.preventDefault()
        onCancel?.()
        return
      }

      if (event.key === 'Tab') {
        const focusable = [cancelBtnRef.current, confirmBtnRef.current].filter(Boolean)
        if (focusable.length === 0) return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, shouldRender, onCancel])

  if (!shouldRender) return null

  const handleConfirm = async () => {
    if (isSubmittingRef.current || isClosing) return
    isSubmittingRef.current = true
    setIsSubmitting(true)

    try {
      await onConfirm?.()
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      {/* Subtle blurred backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-slate-900/45 backdrop-blur-xs',
          isClosing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
        )}
        onClick={() => {
          if (!isSubmittingRef.current) onCancel?.()
        }}
        aria-hidden="true"
      />

      {/* Centered modal panel */}
      <div
        className={cn(
          'relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-md flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl sm:p-7',
          isClosing ? 'animate-modal-out' : 'animate-modal-in'
        )}
      >
        <div className="flex flex-col items-center overflow-y-auto text-center sm:items-start sm:text-left">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/80">
            <LogOut className="h-6 w-6" aria-hidden="true" />
          </div>

          <h2
            id={titleId}
            className="mt-4 text-xl font-bold tracking-tight text-slate-900"
          >
            Confirm Logout
          </h2>

          <p className="mt-2 text-sm font-medium text-slate-800">
            Are you sure you want to logout?
          </p>

          <p id={descId} className="mt-1.5 text-sm leading-relaxed text-slate-500">
            You&apos;ll need to login again to access your MediAssist AI account.
          </p>
        </div>

        <div className="mt-6 flex shrink-0 flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
          <Button
            ref={cancelBtnRef}
            type="button"
            variant="outline"
            size="md"
            disabled={isSubmitting}
            onClick={() => onCancel?.()}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            ref={confirmBtnRef}
            type="button"
            variant="danger"
            size="md"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Logging out…
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Yes, Logout
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
