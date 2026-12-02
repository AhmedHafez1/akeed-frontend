'use client'

import { ExternalLink } from 'lucide-react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { trackMarketingEvent } from '@/features/marketing/domain/marketingEvents'
import { useAcquisition } from '@/features/marketing/domain/useAcquisition'
import { AcquisitionCta } from '@/features/marketing/ui/components/AcquisitionCta'

export const SHOPIFY_PRICING_ID = 'pricing-shopify'

/**
 * The way to the Shopify plans. They are listed and billed on Shopify, so this
 * page names no plan, price or allowance of theirs.
 */
export function ShopifyGateway() {
  const t = useTranslations('pricing_credits')
  const { targets } = useAcquisition()

  return (
    <div
      id={SHOPIFY_PRICING_ID}
      className="border-primary-border bg-card rounded-panel mt-4 flex scroll-mt-24 flex-col items-center gap-3.5 border px-5 py-6 text-center lg:flex-row lg:gap-5 lg:px-8 lg:py-5 lg:text-start"
    >
      <Image
        src="/images/landing/logos/shopify_icon_1.png"
        alt=""
        width={52}
        height={52}
        unoptimized
        className="size-13 shrink-0 object-contain"
      />
      <div className="min-w-0 lg:flex-1">
        <h3 className="text-foreground text-lg leading-(--leading-title) font-bold">
          {t('shopify_title')}
        </h3>
        <p className="text-muted-foreground mt-1 text-sm leading-(--leading-body) text-pretty">
          {t('shopify_body')}
        </p>
        <p className="text-foreground mt-1 text-sm leading-(--leading-body) font-semibold">
          {t('shopify_bill')}
        </p>
      </div>
      <AcquisitionCta
        target={targets.shopify}
        label={t('shopify_cta')}
        variant="compactSecondary"
        className="min-h-13 w-full px-6 text-center text-[0.9375rem] lg:w-auto"
        onNavigate={() =>
          trackMarketingEvent('pricing_shopify_listing_clicked')
        }
        trailing={
          <ExternalLink
            aria-hidden="true"
            className="text-muted-foreground size-4 shrink-0 rtl:-scale-x-100"
          />
        }
      />
    </div>
  )
}
