import { cn } from '@/utils/cn'

/**
 * Accessible labeled text input primitive styled for healthcare forms.
 * Supports optional icon, inline validation error, and helper text.
 */
export function Input({
  id,
  label,
  type = 'text',
  placeholder,
  autoComplete,
  icon: Icon,
  error,
  helperText,
  className,
  ...props
}) {
  const errorId = error && id ? `${id}-error` : undefined
  const helperId = helperText && !error && id ? `${id}-helper` : undefined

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
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || helperId}
          className={cn(
            'block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900',
            'placeholder:text-slate-400 shadow-xs transition-colors',
            'focus:outline-none focus:ring-2',
            error
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
            Icon && 'pl-10',
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-slate-500">
          {helperText}
        </p>
      )}
    </div>
  )
}
