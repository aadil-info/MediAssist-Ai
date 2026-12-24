import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/common'
import { Alert, Badge, Button, Card, Container, Input, Select } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { extractApiError } from '@/services/apiClient'
import { getDashboardRouteByRole, ROUTES } from '@/utils/constants'
import { PUBLIC_ROLES, validateRegisterForm } from '@/utils/validators'

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'patient',
}

/**
 * Connected Registration page calling POST /api/auth/register with validation,
 * loading state, backend error reporting, and post-registration success feedback.
 */
export function Register() {
  const { register } = useAuth()

  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registeredUser, setRegisteredUser] = useState(null)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (apiError) {
      setApiError(null)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateRegisterForm(formValues)
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setFieldErrors({})
    setApiError(null)
    setIsSubmitting(true)

    try {
      const createdUser = await register({
        name: formValues.name,
        email: formValues.email,
        password: formValues.password,
        role: formValues.role,
      })
      setRegisteredUser(createdUser)
      setFormValues(INITIAL_FORM)
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to create your account. Please try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center py-12 sm:py-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_60%_55%_at_50%_0%,rgba(20,184,166,0.09),transparent)]"
        aria-hidden="true"
      />

      <Container>
        <div className="mx-auto max-w-md">
          <div className="mb-6 flex justify-center">
            <BrandLogo />
          </div>

          <Card className="p-6 shadow-[var(--shadow-card)] sm:p-8">
            {registeredUser ? (
              <div className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-inset ring-teal-200">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>

                <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                  Account created successfully
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  Welcome to MediAssist AI,{' '}
                  <span className="font-semibold text-slate-900">
                    {registeredUser.name}
                  </span>
                  . Your workspace is ready.
                </p>

                <Alert
                  variant="success"
                  title="Registration confirmed"
                  className="mt-5 text-left"
                >
                  Signed in as <strong>{registeredUser.email}</strong> (
                  <span className="capitalize">{registeredUser.role}</span>).
                </Alert>

                <div className="mt-6 flex flex-col gap-2.5">
                  <Button
                    to={getDashboardRouteByRole(registeredUser.role)}
                    variant="teal"
                    size="md"
                    className="w-full"
                  >
                    Go to Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button to={ROUTES.HOME} variant="outline" size="md" className="w-full">
                    Return to Home
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center">
                  <Badge tone="teal" className="mb-3">
                    Get Started
                  </Badge>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Create your account
                  </h1>
                  <p className="mt-2 text-sm text-slate-600">
                    Join MediAssist AI as a patient or clinician.
                  </p>
                </div>

                {apiError && (
                  <Alert
                    variant="error"
                    title="Registration failed"
                    details={apiError.details}
                    className="mt-5"
                  >
                    {apiError.message}
                  </Alert>
                )}

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <Input
                    id="register-name"
                    name="name"
                    label="Full name"
                    type="text"
                    placeholder="Dr. Sarah Patel"
                    autoComplete="name"
                    icon={User}
                    value={formValues.name}
                    onChange={handleChange}
                    error={fieldErrors.name}
                    disabled={isSubmitting}
                  />
                  <Select
                    id="register-role"
                    name="role"
                    label="Account type"
                    icon={ShieldCheck}
                    options={PUBLIC_ROLES}
                    value={formValues.role}
                    onChange={handleChange}
                    error={fieldErrors.role}
                    disabled={isSubmitting}
                  />
                  <Input
                    id="register-email"
                    name="email"
                    label="Email address"
                    type="email"
                    placeholder="sarah@clinic.org"
                    autoComplete="email"
                    icon={Mail}
                    value={formValues.email}
                    onChange={handleChange}
                    error={fieldErrors.email}
                    disabled={isSubmitting}
                  />
                  <Input
                    id="register-password"
                    name="password"
                    label="Password"
                    type="password"
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    icon={Lock}
                    helperText="Minimum 8 characters with at least one letter and one number."
                    value={formValues.password}
                    onChange={handleChange}
                    error={fieldErrors.password}
                    disabled={isSubmitting}
                  />
                  <Input
                    id="register-confirm-password"
                    name="confirmPassword"
                    label="Confirm password"
                    type="password"
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    icon={Lock}
                    value={formValues.confirmPassword}
                    onChange={handleChange}
                    error={fieldErrors.confirmPassword}
                    disabled={isSubmitting}
                  />

                  <Button
                    type="submit"
                    variant="teal"
                    size="md"
                    disabled={isSubmitting}
                    className="mt-2 w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Creating Account…
                      </>
                    ) : (
                      'Create Account'
                    )}
                  </Button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                  Already have an account?{' '}
                  <Link
                    to={ROUTES.LOGIN}
                    className="font-semibold text-brand-600 hover:text-teal-600 hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </>
            )}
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
