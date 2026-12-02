'use client'

import { useTranslations } from 'next-intl'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { Container } from '@/shared/ui/container'
import { Section } from '@/shared/ui/section'
import { OutcomeTree } from './outcomes/OutcomeTree'

/**
 * What the merchant does with each possible answer to a confirmation request,
 * told as a branching tree rather than a sequence.
 */
function Outcomes() {
  const t = useTranslations('outcomes')
  const { isRTL } = useLocaleInfo()

  return (
    // The darker muted ink keeps grey text readable, as in How It Works.
    <Section
      id="outcomes"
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
        <OutcomeTree isRTL={isRTL} />
      </Container>
    </Section>
  )
}

export default Outcomes
