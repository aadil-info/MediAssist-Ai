import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  Check,
  CheckCheck,
  Loader2,
  Trash2,
} from 'lucide-react'
import {
  deleteNotificationRequest,
  listNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
} from '@/services/notificationService'
import { cn } from '@/utils/cn'

const TYPE_STYLE_MAP = {
  appointment_booked: {
    Icon: CalendarCheck2,
    classes: 'bg-brand-50 text-brand-600 ring-brand-200/70',
  },
  appointment_confirmed: {
    Icon: CalendarCheck2,
    classes: 'bg-teal-50 text-teal-600 ring-teal-200/80',
  },
  appointment_cancelled: {
    Icon: CalendarX2,
    classes: 'bg-rose-50 text-rose-600 ring-rose-200/80',
  },
  appointment_completed: {
    Icon: CheckCheck,
    classes: 'bg-slate-100 text-slate-600 ring-slate-200/80',
  },
  appointment_reminder: {
    Icon: CalendarClock,
    classes: 'bg-amber-50 text-amber-600 ring-amber-200/80',
  },
  system: {
    Icon: Bell,
    classes: 'bg-brand-50 text-brand-600 ring-brand-200/70',
  },
}

function formatTimeLabel(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Reusable NotificationCenter bell button and responsive dropdown panel.
 * Supports unread badge, mark-as-read, mark-all-as-read, and permanent deletion.
 */
export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const containerRef = useRef(null)

  const fetchNotifications = useCallback(async ({ showSpinner = false } = {}) => {
    if (showSpinner) setIsLoading(true)
    try {
      const response = await listNotificationsRequest({ page: 1, limit: 20 })
      setNotifications(response?.data?.notifications || [])
      setUnreadCount(response?.data?.unreadCount ?? 0)
    } catch {
      // Fail quietly in navbar polling; never disrupt dashboard navigation
    } finally {
      if (showSpinner) setIsLoading(false)
    }
  }, [])

  // Initial load + gentle 60-second background poll
  useEffect(() => {
    let isMounted = true

    const loadInitial = async () => {
      try {
        const response = await listNotificationsRequest({ page: 1, limit: 20 })
        if (!isMounted) return
        setNotifications(response?.data?.notifications || [])
        setUnreadCount(response?.data?.unreadCount ?? 0)
      } catch {
        // Ignore silent initial fetch failure
      }
    }

    loadInitial()
    const intervalId = window.setInterval(() => {
      fetchNotifications()
    }, 60_000)

    return () => {
      isMounted = false
      window.clearInterval(intervalId)
    }
  }, [fetchNotifications])

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleToggle = () => {
    const nextOpen = !isOpen
    setIsOpen(nextOpen)
    if (nextOpen) {
      fetchNotifications({ showSpinner: notifications.length === 0 })
    }
  }

  const handleMarkRead = async (id) => {
    setBusyId(id)
    try {
      const response = await markNotificationReadRequest(id)
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      )
      if (typeof response?.data?.unreadCount === 'number') {
        setUnreadCount(response.data.unreadCount)
      } else {
        setUnreadCount((c) => Math.max(0, c - 1))
      }
    } catch {
      // Keep current state safely
    } finally {
      setBusyId(null)
    }
  }

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return
    setIsMarkingAll(true)
    try {
      await markAllNotificationsReadRequest()
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
    } catch {
      // Keep current state safely
    } finally {
      setIsMarkingAll(false)
    }
  }

  const handleDelete = async (id) => {
    setBusyId(id)
    try {
      const response = await deleteNotificationRequest(id)
      setNotifications((prev) => prev.filter((item) => item.id !== id))
      if (typeof response?.data?.unreadCount === 'number') {
        setUnreadCount(response.data.unreadCount)
      }
    } catch {
      // Keep current state safely
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={cn(
          'relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-slate-600 transition-colors',
          isOpen
            ? 'border-brand-300 bg-brand-50 text-brand-700'
            : 'border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900'
        )}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Notification center"
          className="fixed inset-x-3 top-18 z-50 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Notifications
              </h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={handleMarkAllRead}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-50"
              >
                {isMarkingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
            {isLoading && notifications.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
                Loading notifications…
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-medium text-slate-700">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Appointment confirmations, updates, and reminders will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const style = TYPE_STYLE_MAP[item.type] || TYPE_STYLE_MAP.system
                const { Icon } = style
                const isBusy = busyId === item.id

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'flex items-start gap-3 px-4 py-3.5 transition-colors',
                      item.isRead ? 'bg-white' : 'bg-teal-50/35'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset',
                        style.classes
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-500"
                            title="Unread"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {item.message}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400">
                          {formatTimeLabel(item.createdAt)}
                        </span>
                        <div className="flex items-center gap-1">
                          {!item.isRead && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMarkRead(item.id)}
                              className="inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-teal-700 hover:bg-teal-100 disabled:opacity-50"
                              title="Mark as read"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Read
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            className="inline-flex cursor-pointer items-center rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            title="Delete notification"
                            aria-label="Delete notification"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
