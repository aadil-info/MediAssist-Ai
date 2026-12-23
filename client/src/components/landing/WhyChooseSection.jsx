import { Layers, Lock, Stethoscope, Zap } from 'lucide-react'
import { SectionHeading } from '@/components/common'
import { Card, Container } from '@/components/ui'
import { WHY_CHOOSE_POINTS } from '@/utils/landingData'

const ICON_MAP = {
  Zap,
  Lock,
  Stethoscope,
  Layers,
}

/**
 * Highlights why healthcare teams choose MediAssist AI.
 */
export function WhyChooseSection() {
  return (
    <section id="why-us" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              align="left"
              eyebrow="Why Choose MediAssist AI"
              eyebrowTone="blue"
              title="Designed for clarity, trust, and long-term growth"
              description="Healthcare software should feel calm and dependable. MediAssist AI pairs thoughtful clinical UX with a clean architecture ready to scale with your organization."
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {WHY_CHOOSE_POINTS.map((point, index) => {
              const Icon = ICON_MAP[point.iconName] || Layers
              const useTeal = index % 2 === 1
              return (
                <Card
                  key={point.id}
                  interactive
                  className={
                    useTeal
                      ? 'border-teal-100/90 bg-teal-50/30 p-6'
                      : 'border-brand-100/90 bg-brand-50/25 p-6'
                  }
                >
                  <div
                    className={
                      useTeal
                        ? 'flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-600 shadow-xs ring-1 ring-inset ring-teal-200/70'
                        : 'flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-xs ring-1 ring-inset ring-brand-200/70'
                    }
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {point.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {point.description}
                  </p>
                </Card>
              )
            })}
          </div>
        </div>
      </Container>
    </section>
  )
}
