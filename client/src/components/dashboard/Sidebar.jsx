import {
  Bot,
  CalendarCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react'
import { BrandLogo } from '@/components/common'
import { cn } from '@/utils/cn'
import { SIDEBAR_NAV_ITEMS } from '@/utils/dashboardData'

const ICON_MAP = {
  LayoutDashboard,
  Bot,
  Stethoscope,
  CalendarCheck2,
  FileText,
  UserRound,
}

function SidebarContent({ activeSection, onSelectSection, onLogout, onClose }) {
  const handleSelect = (id) => {
    onSelectSection(id)
    onClose?.()
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-5">
        <BrandLogo />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Dashboard Navigation">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.iconName] || LayoutDashboard
          const isActive = activeSection === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-gradient-to-r from-brand-50 to-teal-50 text-brand-700 ring-1 ring-inset ring-brand-200/70'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  isActive ? 'text-teal-600' : 'text-slate-400'
                )}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="border-t border-slate-200/80 p-3">
        <button
          type="button"
          onClick={() => {
            onClose?.()
            onLogout()
          }}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )
}

/**
 * Reusable responsive dashboard sidebar: fixed rail on desktop, slide-over drawer on mobile/tablet.
 */
export function Sidebar({
  activeSection,
  onSelectSection,
  onLogout,
  isOpen = false,
  onClose,
}) {
  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80">
        <SidebarContent
          activeSection={activeSection}
          onSelectSection={onSelectSection}
          onLogout={onLogout}
        />
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 shadow-xl">
            <SidebarContent
              activeSection={activeSection}
              onSelectSection={onSelectSection}
              onLogout={onLogout}
              onClose={onClose}
            />
          </aside>
        </div>
      )}
    </>
  )
}
