import { useEffect, useState } from 'react'
import { ArrowLeft, Loader2, Lock, Mail } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/common'
import { Alert, Badge, Button, Card, Container, Input } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { extractApiError } from '@/services/apiClient'
import { ROUTES } from '@/utils/constants'
import { validateLoginForm } from '@/utils/validators'

const INITIAL_FORM = {
  email: '',
  password: '',
}

/**
 * Connected Login page calling POST /api/auth/login with validation,
 * loading state, backend error reporting, and redirect to the dashboard.
 */
export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    login,
    user,
    isAuthenticated,
    isInitializing,
    sessionMessage,
    clearSessionMessage,
  } = useAuth()

  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const getDefaultDashboard = (role) => {
    if (role === 'admin') return ROUTES.ADMIN_DASHBOARD
    if (role === 'doctor') return ROUTES.DOCTOR_DASHBOARD
    return ROUTES.DASHBOARD
  }

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate(getDefaultDashboard(user?.role), { replace: true })
    }
  }, [isAuthenticated, isInitializing, navigate, user?.role])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (apiError) {
      setApiError(null)
    }
    if (sessionMessage) {
      clearSessionMessage()
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateLoginForm(formValues)
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setFieldErrors({})
    setApiError(null)
    setIsSubmitting(true)

    try {
      const signedInUser = await login(formValues)
      const target = location.state?.from || getDefaultDashboard(signedInUser?.role)
      navigate(target, { replace: true })
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to sign in. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center py-12 sm:py-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_60%_55%_at_50%_0%,rgba(37,99,235,0.08),transparent)]"
        aria-hidden="true"
      />

      <Container>
        <div className="mx-auto max-w-md">
          <div className="mb-6 flex justify-center">
            <BrandLogo />
          </div>

          <Card className="p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div className="text-center">
              <Badge tone="blue" className="mb-3">
                Account Access
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your workspace
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Enter your clinic credentials to continue to MediAssist AI.
              </p>
            </div>

            {sessionMessage && !apiError && (
              <Alert variant="warning" title="Session Ended" className="mt-5">
                {sessionMessage}
              </Alert>
            )}

            {apiError && (
              <Alert
                variant="error"
                title="Sign in failed"
                details={apiError.details}
                className="mt-5"
              >
                {apiError.message}
              </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Input
                id="login-email"
                name="email"
                label="Email address"
                type="email"
                placeholder="name@clinic.org"
                autoComplete="email"
                icon={Mail}
                value={formValues.email}
                onChange={handleChange}
                error={fieldErrors.email}
                disabled={isSubmitting}
              />
              <Input
                id="login-password"
                name="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                icon={Lock}
                value={formValues.password}
                onChange={handleChange}
                error={fieldErrors.password}
                disabled={isSubmitting}
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                className="mt-2 w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Signing In…
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New to MediAssist AI?{' '}
              <Link
                to={ROUTES.REGISTER}
                className="font-semibold text-brand-600 hover:text-teal-600 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </Card>

          <div className="mt-6 text-center">
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-brand-600"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
