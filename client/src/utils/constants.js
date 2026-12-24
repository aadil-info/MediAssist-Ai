export const APP_CONFIG = {
  name: 'MediAssist AI',
  tagline: 'Intelligent Healthcare Assistance Platform',
  description:
    'A modern healthcare SaaS workspace uniting calm clinical workflows, AI-assisted intake readiness, and coordinated care delivery.',
  supportEmail: 'hello@mediassist.ai',
}

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  DOCTOR_DASHBOARD: '/doctor-dashboard',
  ADMIN_DASHBOARD: '/admin-dashboard',
}

export const ROLE_DASHBOARD_ROUTES = Object.freeze({
  patient: ROUTES.DASHBOARD,
  doctor: ROUTES.DOCTOR_DASHBOARD,
  admin: ROUTES.ADMIN_DASHBOARD,
})

export const ROLE_LABELS = Object.freeze({
  patient: 'Patient',
  doctor: 'Doctor',
  admin: 'Admin',
})

/**
 * Returns the authorized dashboard route for a verified backend user role.
 */
export function getDashboardRouteByRole(role) {
  return ROLE_DASHBOARD_ROUTES[role] || ROUTES.LOGIN
}

/**
 * Checks whether a redirect path is authorized for the given user role.
 * Prevents stale `location.state.from` redirects from sending users to another role's dashboard.
 */
export function isRouteAllowedForRole(pathname, role) {
  if (!pathname || typeof pathname !== 'string') return false
  if (pathname === ROUTES.DASHBOARD) return role === 'patient'
  if (pathname === ROUTES.DOCTOR_DASHBOARD) return role === 'doctor'
  if (pathname === ROUTES.ADMIN_DASHBOARD) return role === 'admin'
  return pathname === ROUTES.HOME
}

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
