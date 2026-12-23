import {
  Activity,
  CalendarCheck2,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { SectionHeading } from '@/components/common'
import { Card, Container } from '@/components/ui'
import { KEY_FEATURES } from '@/utils/landingData'

const ICON_MAP = {
  Sparkles,
  CalendarCheck2,
  ClipboardList,
  Users,
  Activity,
  ShieldCheck,
}

/**
 * Responsive 6-card grid highlighting key MediAssist AI platform capabilities.
 */
export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Key Features"
          eyebrowTone="blue"
          title="Purpose-built tools for modern healthcare teams"
          description="Modular capabilities crafted to simplify intake, clarify schedules, and elevate care coordination without overwhelming your staff."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {KEY_FEATURES.map((feature) => {
            const Icon = ICON_MAP[feature.iconName] || Activity
            const isTeal = feature.accent === 'teal'
            return (
              <Card key={feature.id} interactive className="flex flex-col gap-4">
                <div
                  className={
                    isTeal
                      ? 'flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-inset ring-teal-200/80'
                      : 'flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70'
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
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
