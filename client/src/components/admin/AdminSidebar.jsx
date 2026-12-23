import {
  BarChart3,
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react'
import { BrandLogo } from '@/components/common'
import { Badge } from '@/components/ui'
import { ADMIN_SECTIONS } from '@/utils/adminData'
import { cn } from '@/utils/cn'

const ICON_MAP = {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarCheck2,
  BarChart3,
}

function SidebarBody({ activeSection, onSelectSection, onLogout, onClose }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-5">
        <div className="flex items-center gap-2">
          <BrandLogo />
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close admin sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="px-4 pt-4">
        <Badge tone="blue" className="w-full justify-center py-1">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Admin Console
        </Badge>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin Navigation">
        {ADMIN_SECTIONS.map((item) => {
          const Icon = ICON_MAP[item.iconName] || LayoutDashboard
          const isActive = activeSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id)
                onClose?.()
              }}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all',
                isActive
                  ? 'bg-gradient-to-r from-brand-50 to-teal-50 text-brand-700 ring-1 ring-inset ring-brand-200/70'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon
                className={cn('h-4 w-4 shrink-0', isActive ? 'text-teal-600' : 'text-slate-400')}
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
 * Responsive navigation sidebar for the Admin Console.
 */
export function AdminSidebar({
  activeSection,
  onSelectSection,
  onLogout,
  isOpen = false,
  onClose,
}) {
  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80">
        <SidebarBody
          activeSection={activeSection}
          onSelectSection={onSelectSection}
          onLogout={onLogout}
        />
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 shadow-xl">
            <SidebarBody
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
