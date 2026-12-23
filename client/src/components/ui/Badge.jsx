import { cn } from '@/utils/cn'

const TONE_STYLES = {
  blue: 'bg-brand-50 text-brand-700 ring-brand-200/70',
  teal: 'bg-teal-50 text-teal-700 ring-teal-200/80',
  sky: 'bg-clinical-50 text-clinical-600 ring-sky-200/70',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/80',
}

/**
 * Small status, eyebrow, or category pill badge.
 */
export function Badge({ children, tone = 'blue', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset',
        TONE_STYLES[tone],
        className
      )}
    >
      {children}
    </span>
  )
}
