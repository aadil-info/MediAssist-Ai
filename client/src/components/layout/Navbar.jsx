import { useState } from 'react'
import { LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/common'
import { Button, Container } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useScrolled } from '@/hooks/useScrolled'
import { cn } from '@/utils/cn'
import { ROUTES } from '@/utils/constants'
import { NAV_LINKS } from '@/utils/landingData'

function NavItem({ item, onClick, className }) {
  const { pathname, hash } = useLocation()
  const target = item.hash ? `${item.to}${item.hash}` : item.to
  const isActive = item.hash
    ? pathname === item.to && hash === item.hash
    : pathname === item.to

  return (
    <Link
      to={target}
      onClick={onClick}
      className={cn(
        'text-sm font-medium transition-colors',
        isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600',
        className
      )}
    >
      {item.label}
    </Link>
  )
}

/**
 * Responsive sticky navigation bar with MediAssist AI branding and Login/Register links.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const isScrolled = useScrolled(8)
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuth()
  const dashboardRoute =
    user?.role === 'admin'
      ? ROUTES.ADMIN_DASHBOARD
      : user?.role === 'doctor'
        ? ROUTES.DOCTOR_DASHBOARD
        : ROUTES.DASHBOARD

  const closeMenu = () => setMobileOpen(false)

  const handleLogout = () => {
    closeMenu()
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-200',
        isScrolled
          ? 'border-b border-slate-200/80 bg-white/95 shadow-xs backdrop-blur-md'
          : 'border-b border-transparent bg-white/85 backdrop-blur-sm'
      )}
    >
      <Container>
        <div className="flex h-16 items-center justify-between gap-6">
          <BrandLogo />

          <nav
            className="hidden items-center gap-8 md:flex"
            aria-label="Primary Navigation"
          >
            {NAV_LINKS.map((item) => (
              <NavItem key={item.label} item={item} />
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                <Button to={dashboardRoute} variant="ghost" size="sm">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Dashboard
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button to={ROUTES.LOGIN} variant="ghost" size="sm">
                  Login
                </Button>
                <Button to={ROUTES.REGISTER} variant="primary" size="sm">
                  Register
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-100 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {NAV_LINKS.map((item) => (
                <NavItem
                  key={item.label}
                  item={item}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-2.5 hover:bg-slate-50"
                />
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {isAuthenticated ? (
                <>
                  <Button
                    to={dashboardRoute}
                    variant="primary"
                    size="md"
                    onClick={closeMenu}
                    className="w-full"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleLogout}
                    className="w-full"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    to={ROUTES.LOGIN}
                    variant="outline"
                    size="md"
                    onClick={closeMenu}
                    className="w-full"
                  >
                    Login
                  </Button>
                  <Button
                    to={ROUTES.REGISTER}
                    variant="primary"
                    size="md"
                    onClick={closeMenu}
                    className="w-full"
                  >
                    Register
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Container>
    </header>
  )
}
