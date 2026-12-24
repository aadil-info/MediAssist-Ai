import { Bot, Check, MessageSquareText, ShieldAlert } from 'lucide-react'
import { SectionHeading } from '@/components/common'
import { Badge, Card, Container } from '@/components/ui'
import { ASSISTANT_CAPABILITIES } from '@/utils/landingData'

/**
 * Introduces the MediAssist AI healthcare assistant concept (static showcase, no live AI API).
 */
export function AssistantIntroSection() {
  return (
    <section
      id="assistant"
      className="scroll-mt-20 border-y border-slate-200/70 bg-gradient-to-b from-slate-50/70 to-white py-20 sm:py-24"
    >
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Card className="overflow-hidden border-teal-100/80 bg-white p-0 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-brand-50/80 to-teal-50/80 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      MediAssist AI Companion
                    </p>
                    <p className="text-xs text-slate-500">
                      Sample intake synthesis view
                    </p>
                  </div>
                </div>
                <Badge tone="teal">Sample View</Badge>
              </div>

              <div className="space-y-4 p-6">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <MessageSquareText className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    Incoming Intake Note
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    &ldquo;Patient reports persistent mild headache over 3 days,
                    requests routine blood pressure check and prescription refill
                    review.&rdquo;
                  </p>
                </div>

                <div className="rounded-xl border border-teal-200/70 bg-teal-50/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                    Structured Brief for Clinician
                  </p>
                  <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                      <span>Primary concern: 3-day mild headache follow-up</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                      <span>Vitals requested: Blood pressure measurement</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                      <span>Action item: Medication refill eligibility check</span>
                    </li>
                  </ul>
                </div>

                <div className="flex items-center gap-2 rounded-lg bg-brand-50/70 px-3.5 py-2.5 text-xs text-brand-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  Illustrative example — AI guidance supports, and never replaces, licensed clinicians.
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-6">
            <SectionHeading
              align="left"
              eyebrow="Meet the Assistant"
              eyebrowTone="teal"
              title="An intelligent co-pilot built to support—never replace—clinicians"
              description="MediAssist AI turns scattered intake notes and administrative checklists into clean, actionable visit briefs so your care team can stay focused on patients."
            />

            <div className="mt-8 space-y-5">
              {ASSISTANT_CAPABILITIES.map((item) => (
                <div key={item.id} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
