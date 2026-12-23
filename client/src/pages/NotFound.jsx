import { ArrowLeft } from 'lucide-react'
import { Button, Container } from '@/components/ui'
import { ROUTES } from '@/utils/constants'

/**
 * Fallback 404 page displayed for unmatched routes.
 */
export function NotFound() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="mx-auto max-w-lg text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">
            404 Error
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Page not found
          </h1>
          <p className="mt-4 text-base text-slate-600">
            The page you requested does not exist or may have been moved.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to={ROUTES.HOME} variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Button>
            <Button to={ROUTES.LOGIN} variant="outline" size="md">
              Go to Login
            </Button>
          </div>
        </div>
      </Container>
    </section>
  )
}
