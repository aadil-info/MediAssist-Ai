import { Card } from '@/components/ui'
import { cn } from '@/utils/cn'

const ACCENT_STYLES = {
  blue: 'bg-brand-50 text-brand-600 ring-brand-200/70',
  teal: 'bg-teal-50 text-teal-600 ring-teal-200/80',
  sky: 'bg-clinical-50 text-clinical-600 ring-sky-200/70',
}

/**
 * Reusable KPI metric card for healthcare dashboard summaries.
 */
export function StatCard({
  label,
  value,
  helperText,
  icon: Icon,
  accent = 'blue',
  className,
}) {
  return (
    <Card className={cn('flex items-start justify-between gap-4 p-5 sm:p-6', className)}>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          {value}
        </p>
        {helperText && (
          <p className="mt-1.5 text-xs text-slate-500">{helperText}</p>
        )}
      </div>

      {Icon && (
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
            ACCENT_STYLES[accent] || ACCENT_STYLES.blue
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
    </Card>
  )
}
