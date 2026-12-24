import { LayoutDashboard, Loader2, LogOut, ShieldAlert } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import {
  getDashboardRouteByRole,
  ROLE_LABELS,
  ROUTES,
} from '@/utils/constants'

/**
 * Route guard protecting authenticated pages and enforcing role-based authorization.
 * Uses only the verified backend user role from AuthContext.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, isInitializing, user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (isInitializing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">
          Verifying your session…
        </p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    const requiredLabels = allowedRoles
      .map((role) => ROLE_LABELS[role] || role)
      .join(' / ')
    const currentRoleLabel = ROLE_LABELS[user?.role] || user?.role || 'Unknown'
    const ownDashboardRoute = getDashboardRouteByRole(user?.role)

    const handleLogout = () => {
      logout()
      navigate(ROUTES.LOGIN, { replace: true })
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <Card className="w-full max-w-md p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            {requiredLabels} Access Only
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            This page is restricted to{' '}
            <span className="font-semibold text-slate-900">{requiredLabels}</span>{' '}
            accounts. You are currently signed in as{' '}
            <span className="font-semibold text-slate-900">{currentRoleLabel}</span>.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {ownDashboardRoute !== ROUTES.LOGIN ? (
              <Button to={ownDashboardRoute} variant="primary" size="md">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Go to {currentRoleLabel} Dashboard
              </Button>
            ) : (
              <Button to={ROUTES.HOME} variant="primary" size="md">
                Back to Home
              </Button>
            )}
            <Button variant="outline" size="md" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Switch Account
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return children
}
