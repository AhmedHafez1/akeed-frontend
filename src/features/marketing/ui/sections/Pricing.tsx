'use client'

import { ArrowDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSectionViewed } from '@/features/marketing/domain/useSectionViewed'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { OWN_NUMBER_PRICING_ENABLED } from '@/shared/config/pricing'
import { Container } from '@/shared/ui/container'
import { Section } from '@/shared/ui/section'
import { MessageCalculator } from './pricing/MessageCalculator'
import { PayAsYouGo } from './pricing/PayAsYouGo'
import { SHOPIFY_PRICING_ID, ShopifyGateway } from './pricing/ShopifyGateway'

interface PricingProps {
  /** Offer the merchant's own number. Defaults to the public flag. */
  showOwnNumber?: boolean
}

export default function Pricing({
  showOwnNumber = OWN_NUMBER_PRICING_ENABLED,
}: PricingProps = {}) {
  const t = useTranslations('pricing_credits')
  const { isRTL } = useLocaleInfo()
  const viewedRef = useSectionViewed<HTMLDivElement>('pricing_section_viewed')

  return (
    <Section
      id="pricing"
      className="px-4 [--muted-foreground:var(--ink-muted)] sm:px-6 lg:px-10"
    >
      <div ref={viewedRef}>
        <Container className="max-w-6xl">
          <LandingSectionHeading
            align="center"
            eyebrow={t('eyebrow')}
            title={t('title')}
            description={t('subtitle')}
            isRTL={isRTL}
          />

          {/*
           * Two billing journeys, both on the page at once: the Akeed account,
           * paid per message, and Shopify, billed by Shopify.
           */}
          <div className="mx-auto max-w-2xl lg:max-w-none">
            <p className="-mt-4 mb-4 text-center text-sm lg:hidden">
              <a
                href={`#${SHOPIFY_PRICING_ID}`}
                className="focus-visible:ring-ring text-muted-foreground inline-flex min-h-11 flex-wrap items-center justify-center gap-x-1.5 rounded-sm px-2 focus-visible:ring-2 focus-visible:outline-none"
              >
                <span>{t('shopify_shortcut')}</span>
                <span className="text-primary inline-flex items-center gap-1 font-semibold">
                  {t('shopify_shortcut_action')}
                  <ArrowDown aria-hidden="true" className="size-4" />
                </span>
              </a>
            </p>

            <div className="border-border bg-card rounded-panel overflow-hidden border lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <PayAsYouGo showOwnNumber={showOwnNumber} />
              <MessageCalculator showOwnNumber={showOwnNumber} />
            </div>

            <ShopifyGateway />
          </div>

          <p className="text-muted-foreground mt-5 text-center text-xs leading-5">
            {t('authoritative_note')}
          </p>
        </Container>
      </div>
    </Section>
  )
}
