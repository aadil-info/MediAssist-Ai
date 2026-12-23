import { cn } from '@/utils/cn'

/**
 * Accessible labeled select dropdown primitive matching Input styling.
 */
export function Select({
  id,
  label,
  options = [],
  icon: Icon,
  error,
  className,
  ...props
}) {
  const errorId = error && id ? `${id}-error` : undefined

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className={cn(
              'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2',
              error ? 'text-rose-400' : 'text-slate-400'
            )}
            aria-hidden="true"
          />
        )}
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className={cn(
            'block w-full appearance-none rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900',
            'shadow-xs transition-colors focus:outline-none focus:ring-2',
            error
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
            Icon && 'pl-10',
            className
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={errorId} className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
