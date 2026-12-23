import { LogOut, Menu } from 'lucide-react'
import { NotificationCenter } from '@/components/dashboard'
import { Badge, Button } from '@/components/ui'
import { getInitials } from '@/utils/dashboardData'

/**
 * Top navigation header for the Admin Dashboard reusing NotificationCenter.
 */
export function AdminNavbar({ title, subtitle, user, onOpenSidebar, onLogout }) {
  const displayName = user?.name || 'Admin'
  const initials = getInitials(displayName)

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
          aria-label="Open admin menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <NotificationCenter />

        <div className="hidden items-center gap-2.5 sm:flex">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-brand-700 text-xs font-bold text-white shadow-xs">
            {initials}
          </span>
          <div className="max-w-[160px] text-left leading-tight">
            <p className="truncate text-sm font-semibold text-slate-900">
              {displayName}
            </p>
            <Badge tone="blue" className="mt-0.5 px-2 py-0 text-[10px] capitalize">
              admin
            </Badge>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onLogout}
          className="hidden sm:inline-flex"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </Button>
      </div>
    </header>
  )
}
