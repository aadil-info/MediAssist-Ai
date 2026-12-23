import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { cn } from '@/utils/cn'

const VARIANT_CONFIG = {
  error: {
    container: 'border-rose-200 bg-rose-50/80 text-rose-800',
    iconColor: 'text-rose-600',
    Icon: AlertCircle,
    role: 'alert',
  },
  success: {
    container: 'border-teal-200 bg-teal-50/80 text-teal-800',
    iconColor: 'text-teal-600',
    Icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50/80 text-amber-800',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
    role: 'alert',
  },
  info: {
    container: 'border-brand-200/80 bg-brand-50/70 text-brand-800',
    iconColor: 'text-brand-600',
    Icon: Info,
    role: 'status',
  },
}

/**
 * Reusable inline status/error feedback banner with optional validation details list.
 */
export function Alert({ variant = 'info', title, children, details = [], className }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info
  const { Icon } = config

  return (
    <div
      role={config.role}
      className={cn(
        'flex items-start gap-2.5 rounded-lg border p-3.5 text-sm',
        config.container,
        className
      )}
    >
      <Icon
        className={cn('mt-0.5 h-4 w-4 shrink-0', config.iconColor)}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-xs leading-relaxed sm:text-sm">{children}</div>}
        {details.length > 0 && (
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
            {details.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
