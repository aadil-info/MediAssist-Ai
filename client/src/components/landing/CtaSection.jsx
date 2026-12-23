import { ArrowRight } from 'lucide-react'
import { Button, Container } from '@/components/ui'
import { ROUTES } from '@/utils/constants'

/**Closing blue-to-teal gradient conversion banner with Register and Login CTAs.
 */
export function CtaSection() {
  return (
    <section className="bg-white pb-20 pt-4 sm:pb-24">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 px-6 py-14 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_50%_0%,rgba(255,255,255,0.20),transparent)]"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start building your calmer clinic workflow
            </h2>
            <p className="mt-4 text-base leading-relaxed text-blue-50 sm:text-lg">
 * 
              Explore the MediAssist AI interface foundation today. Full account
              authentication, backend services, and AI features will connect seamlessly
              in the next stage.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                to={ROUTES.REGISTER}
                variant="outline"
                size="lg"
                className="border-white bg-white text-brand-700 hover:bg-teal-50"
              >
                Create Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                to={ROUTES.LOGIN}
                variant="ghost"
                size="lg"
                className="border border-white/35 text-white hover:bg-white/10 hover:text-white"
              >
                Login
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
