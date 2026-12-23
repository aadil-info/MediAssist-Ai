import { Link } from 'react-router-dom'
import { APP_CONFIG, ROUTES } from '@/utils/constants'
import { cn } from '@/utils/cn'

/**
 * Reusable MediAssist AI logo mark (blue-to-teal gradient) and wordmark.
 */
export function BrandLogo({ className, showWordmark = true }) {
  return (
    <Link
      to={ROUTES.HOME}
      className={cn(
        'inline-flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90',
        className
      )}
      aria-label={`${APP_CONFIG.name} Home`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-xs">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M10.5 4.5a1.5 1.5 0 0 1 3 0v6h6a1.5 1.5 0 0 1 0 3h-6v6a1.5 1.5 0 0 1-3 0v-6h-6a1.5 1.5 0 0 1 0-3h6v-6Z" />
        </svg>
      </span>
      {showWordmark && (
        <span className="text-lg font-bold tracking-tight">
          MediAssist{' '}
          <span className="bg-gradient-to-r from-brand-600 to-teal-600 bg-clip-text text-transparent">
            AI
          </span>
        </span>
      )}
    </Link>
  )
}
