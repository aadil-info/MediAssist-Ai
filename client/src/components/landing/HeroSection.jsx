import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react'
import { Badge, Button, Card, Container } from '@/components/ui'
import { ROUTES } from '@/utils/constants'
import { HERO_METRICS, HERO_PREVIEW_ITEMS } from '@/utils/landingData'

/**
 * Split hero section featuring value proposition, Login/Register CTAs, and static preview card.
 */
export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pt-20">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(ellipse_65%_55%_at_25%_-5%,rgba(37,99,235,0.10),transparent),radial-gradient(ellipse_55%_45%_at_80%_10%,rgba(20,184,166,0.10),transparent)]"
        aria-hidden="true"
      />

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <Badge tone="teal" className="mb-6">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Healthcare AI Assistance Platform
            </Badge>

            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem]">
              Smarter workflows for{' '}
              <span className="bg-gradient-to-r from-brand-600 to-teal-600 bg-clip-text text-transparent">
                connected patient care.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              MediAssist AI helps clinics and care teams organize patient intake,
              structure pre-visit context, and coordinate follow-ups inside a calm,
              modern workspace built around clinician trust.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to={ROUTES.REGISTER} variant="primary" size="lg">
                Get Started Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button to={ROUTES.LOGIN} variant="outline" size="lg">
                Sign In to Workspace
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Privacy-first architecture
              </span>
              <span className="inline-flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Clinician-in-the-loop design
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              <div
                className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-brand-50 via-teal-50 to-white blur-xl"
                aria-hidden="true"
              />

              <Card className="overflow-hidden border-slate-200/90 p-0 shadow-[var(--shadow-card)]">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                    <span className="text-sm font-semibold text-slate-800">
                      MediAssist Workspace Preview
                    </span>
                  </div>
                  <Badge tone="blue">Workspace Preview</Badge>
                </div>

                <div className="space-y-3 p-5 sm:p-6">
                  <div className="grid grid-cols-2 gap-3 pb-1">
                    {HERO_METRICS.map((metric) => {
                      const isTeal = metric.tone === 'teal'
                      return (
                        <div
                          key={metric.label}
                          className={
                            isTeal
                              ? 'rounded-xl border border-teal-100 bg-teal-50/70 p-4'
                              : 'rounded-xl border border-brand-100 bg-brand-50/70 p-4'
                          }
                        >
                          <p
                            className={
                              isTeal
                                ? 'text-xs font-medium text-teal-700'
                                : 'text-xs font-medium text-brand-700'
                            }
                          >
                            {metric.label}
                          </p>
                          <p className="mt-1 text-xl font-bold text-slate-900">
                            {metric.value}
                          </p>
                        </div>
                      )
                    })}
                  </div>

                  {HERO_PREVIEW_ITEMS.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/70 bg-white p-4 transition-colors hover:border-teal-200"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                      <Badge tone={item.tone} className="shrink-0">
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
