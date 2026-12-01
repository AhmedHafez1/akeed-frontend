'use client'

import { useTranslations } from 'next-intl'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useMockupTemplate } from '@/features/marketing/ui/components/useMockupTemplate'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { Container } from '@/shared/ui/container'
import { Section } from '@/shared/ui/section'
import { CustomerConfirmsArt } from './howItWorks/art/CustomerConfirmsArt'
import { OrderReceivedArt } from './howItWorks/art/OrderReceivedArt'
import { ReadyToShipArt } from './howItWorks/art/ReadyToShipArt'
import { HowItWorksStep } from './howItWorks/HowItWorksStep'

/**
 * One flow for every order source, told as three connected steps. It names no
 * store platform; the sections further down cover where orders come from.
 */
function HowItWorks() {
  const t = useTranslations('how_it_works')
  const { isRTL } = useLocaleInfo()
  const { template } = useMockupTemplate()

  const steps = [
    { key: 'order', art: <OrderReceivedArt isRTL={isRTL} /> },
    {
      key: 'confirm',
      art: (
        <CustomerConfirmsArt isRTL={isRTL} confirmLabel={template.confirm} />
      ),
    },
    { key: 'ship', art: <ReadyToShipArt /> },
  ] as const

  return (
    // The darker muted ink keeps grey text readable on the light canvas.
    <Section
      id="how-it-works"
      className="relative overflow-hidden px-4 [--muted-foreground:var(--ink-muted)] sm:px-6 lg:px-10"
    >
      <Container className="max-w-6xl">
        <LandingSectionHeading
          align="center"
          eyebrow={t('section_title')}
          title={t('main_title')}
          description={t('description')}
          isRTL={isRTL}
        />

        <ol className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-8">
          {steps.map((step, index) => (
            <HowItWorksStep
              key={step.key}
              index={index}
              art={step.art}
              title={t(`steps.${step.key}.title`)}
              description={t(`steps.${step.key}.description`)}
            />
          ))}
        </ol>
      </Container>
    </Section>
  )
}

export default HowItWorks
