'use client'

import { ArrowRight, Gift, MessageCircle, Smartphone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { trackMarketingEvent } from '@/features/marketing/domain/marketingEvents'
import { useAcquisition } from '@/features/marketing/domain/useAcquisition'
import { AcquisitionCta } from '@/features/marketing/ui/components/AcquisitionCta'
import {
  CREDIT_FREE_MESSAGES,
  CREDIT_MESSAGE_PRICE_MINOR,
  OWN_NUMBER_MESSAGE_PRICE_MINOR,
} from '@/shared/config/pricing'
import { formatCredits } from '@/shared/lib/money'
import { cn } from '@/shared/lib/utils'
import { SendingOption } from './SendingOption'

interface PayAsYouGoProps {
  showOwnNumber: boolean
}

/** Paying per message from an Akeed account: free messages, rates, signup. */
export function PayAsYouGo({ showOwnNumber }: PayAsYouGoProps) {
  const t = useTranslations('pricing_credits')
  const { locale, targets } = useAcquisition()

  return (
    <div className="p-5 sm:p-8">
      <h3 className="text-foreground text-[1.375rem] leading-(--leading-title) font-bold">
        {t('account_title')}
      </h3>
      <p className="text-muted-foreground mt-1 text-sm leading-(--leading-body) text-pretty">
        {t('account_audience')}
      </p>

      <p className="bg-primary-subtle text-primary-subtle-foreground rounded-card mt-5 flex items-center gap-3 px-4 py-3">
        <Gift aria-hidden="true" className="size-7 shrink-0" />
        <span className="flex flex-wrap items-center gap-x-2.5">
          {t.rich('free_offer', {
            count: formatCredits(CREDIT_FREE_MESSAGES, locale),
            n: (chunks) => (
              <span className="text-[2.75rem] leading-(--leading-title) font-bold tabular-nums">
                {chunks}
              </span>
            ),
            label: (chunks) => (
              <span className="text-foreground text-[1.0625rem] leading-(--leading-body) font-bold">
                {chunks}
              </span>
            ),
          })}
        </span>
      </p>

      <ul
        className={cn('mt-2 grid sm:mt-5', showOwnNumber && 'sm:grid-cols-2')}
      >
        <SendingOption
          icon={MessageCircle}
          title={t('akeed_title')}
          body={t('akeed_body')}
          priceMinor={CREDIT_MESSAGE_PRICE_MINOR}
          unit={t('per_message')}
        />
        {showOwnNumber && (
          <SendingOption
            icon={Smartphone}
            title={t('own_title')}
            body={t('own_body')}
            priceMinor={OWN_NUMBER_MESSAGE_PRICE_MINOR}
            unit={t('own_unit')}
            disclosure={t('meta_note')}
          />
        )}
      </ul>

      <div className="mt-3 flex flex-col gap-2 sm:mt-6 sm:flex-row sm:items-center sm:gap-4">
        <AcquisitionCta
          target={targets.standalone}
          label={t('cta')}
          variant="primary"
          className="h-auto min-h-13 gap-2.5 px-6 py-2 text-center text-[1.0625rem] font-semibold"
          onNavigate={() => trackMarketingEvent('pricing_signup_clicked')}
          trailing={
            <ArrowRight
              aria-hidden="true"
              className="size-5 shrink-0 rtl:-scale-x-100"
            />
          }
        />
        <p className="text-muted-foreground text-center text-sm sm:text-start">
          {t('cta_note')}
        </p>
      </div>
    </div>
  )
}
