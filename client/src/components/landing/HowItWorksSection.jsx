import { BrainCircuit, FileInput, HeartPulse } from 'lucide-react'
import { SectionHeading } from '@/components/common'
import { Card, Container } from '@/components/ui'
import { HOW_IT_WORKS_STEPS } from '@/utils/landingData'

const ICON_MAP = {
  FileInput,
  BrainCircuit,
  HeartPulse,
}

/**
 * Three-step overview showing how clinics move from intake to completed care.
 */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-slate-200/70 bg-slate-50/60 py-20 sm:py-24"
    >
      <Container>
        <SectionHeading
          eyebrow="How It Works"
          eyebrowTone="teal"
          title="Three simple steps from intake to follow-up"
          description="A calm, predictable workflow designed to integrate cleanly into busy outpatient clinics and growing care teams."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = ICON_MAP[item.iconName] || HeartPulse
            return (
              <Card key={item.step} className="flex flex-col gap-5 p-8">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-sm font-bold text-white shadow-xs">
                    {item.step}
                  </span>
                  <Icon className="h-5 w-5 text-teal-600" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </Card>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
