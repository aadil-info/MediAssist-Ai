import { cn } from '@/utils/cn'

/**
 * Reusable surface card container with subtle border and optional hover lift.
 */
export function Card({ children, interactive = false, className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-[var(--shadow-soft)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
