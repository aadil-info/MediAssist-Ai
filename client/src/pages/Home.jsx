import {
  AssistantIntroSection,
  CtaSection,
  FeaturesSection,
  HeroSection,
  HowItWorksSection,
  WhyChooseSection,
} from '@/components/landing'

/**
 * Primary MediAssist AI landing page composing modular healthcare sections.
 */
export function Home() {
  return (
    <>
      <HeroSection />
      <AssistantIntroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <WhyChooseSection />
      <CtaSection />
    </>
  )
}
