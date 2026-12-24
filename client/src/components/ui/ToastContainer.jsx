import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react'
import { cn } from '@/utils/cn'

const TOAST_STYLES = {
  success: {
    container: 'border-teal-200/90 bg-white/95 shadow-[var(--shadow-card)]',
    iconWrap: 'bg-teal-50 text-teal-600 ring-teal-200/80',
    bar: 'bg-gradient-to-r from-brand-500 to-teal-500',
    Icon: CheckCircle2,
    role: 'status',
  },
  neutral: {
    container: 'border-slate-200/90 bg-white/95 shadow-[var(--shadow-card)]',
    iconWrap: 'bg-brand-50 text-brand-600 ring-brand-200/70',
    bar: 'bg-gradient-to-r from-slate-400 to-brand-500',
    Icon: Info,
    role: 'status',
  },
  error: {
    container: 'border-rose-200/90 bg-white/95 shadow-[var(--shadow-card)]',
    iconWrap: 'bg-rose-50 text-rose-600 ring-rose-200/80',
    bar: 'bg-rose-500',
    Icon: AlertCircle,
    role: 'alert',
  },
  warning: {
    container: 'border-amber-200/90 bg-white/95 shadow-[var(--shadow-card)]',
    iconWrap: 'bg-amber-50 text-amber-600 ring-amber-200/80',
    bar: 'bg-amber-500',
    Icon: AlertTriangle,
    role: 'alert',
  },
}

function ToastItem({ toast, onDismiss }) {
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.neutral
  const { Icon } = style

  return (
    <div
      role={style.role}
      aria-live={style.role === 'alert' ? 'assertive' : 'polite'}
      className={cn(
        'pointer-events-auto relative overflow-hidden rounded-2xl border backdrop-blur-md',
        style.container,
        toast.isExiting ? 'animate-toast-out' : 'animate-toast-in'
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <span
          className={cn(
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
            style.iconWrap
          )}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          {toast.title && (
            <p className="text-sm font-semibold leading-tight text-slate-900">
              {toast.title}
            </p>
          )}
          {toast.message && (
            <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
              {toast.message}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Close notification"
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {toast.duration > 0 && !toast.isExiting && (
        <div className="h-0.5 w-full bg-slate-100">
          <div
            className={cn('h-full w-full animate-toast-progress', style.bar)}
            style={{ animationDuration: `${toast.duration}ms` }}
          />
        </div>
      )}
    </div>
  )
}

/**
 * Top-right responsive viewport container rendering active toast notifications.
 */
export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col gap-3 sm:left-auto sm:right-5 sm:top-5 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
