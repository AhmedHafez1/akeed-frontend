'use client'

import { useId, useRef, useState, type CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { trackMarketingEvent } from '@/features/marketing/domain/marketingEvents'
import {
  clampToSlider,
  MESSAGE_ESTIMATE,
  sanitizeMessageCount,
} from '@/features/marketing/domain/messageEstimate'
import { getPublicPriceValues } from '@/features/marketing/domain/publicPrices'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import {
  CREDIT_CURRENCY,
  CREDIT_MESSAGE_PRICE_MINOR,
  OWN_NUMBER_MESSAGE_PRICE_MINOR,
} from '@/shared/config/pricing'
import { formatBalance } from '@/shared/lib/balanceMoney'
import { formatCredits } from '@/shared/lib/money'
import { cn } from '@/shared/lib/utils'

interface MessageCalculatorProps {
  showOwnNumber: boolean
}

/**
 * What an expected number of messages costs. It counts messages, not orders,
 * because a reminder is charged too.
 */
export function MessageCalculator({ showOwnNumber }: MessageCalculatorProps) {
  const t = useTranslations('pricing_credits')
  const { locale } = useLocaleInfo()
  const inputId = useId()
  const noteId = useId()
  const [text, setText] = useState<string>(String(MESSAGE_ESTIMATE.initial))
  const used = useRef(false)

  const count = Number(text)
  const sliderValue = clampToSlider(count)
  const fill =
    ((sliderValue - MESSAGE_ESTIMATE.min) /
      (MESSAGE_ESTIMATE.max - MESSAGE_ESTIMATE.min)) *
    100

  const change = (next: string) => {
    setText(next)
    if (used.current) return
    used.current = true
    trackMarketingEvent('pricing_calculator_used')
  }

  const results = [
    {
      key: 'akeed',
      label: t('result_akeed'),
      note: t('result_akeed_note'),
      priceMinor: CREDIT_MESSAGE_PRICE_MINOR,
    },
    ...(showOwnNumber
      ? [
          {
            key: 'own',
            label: t('result_own'),
            note: t('result_own_note'),
            priceMinor: OWN_NUMBER_MESSAGE_PRICE_MINOR,
          },
        ]
      : []),
  ]

  return (
    <div className="bg-primary/4 border-border flex flex-col justify-center border-t p-5 sm:p-8 lg:border-s lg:border-t-0">
      <h3 className="text-foreground text-lg leading-(--leading-title) font-bold">
        {t('calc_title')}
      </h3>

      <label
        htmlFor={inputId}
        className="text-muted-foreground mt-4 block text-sm leading-(--leading-body)"
      >
        {t('calc_label')}
      </label>
      <div className="mt-2 flex items-center gap-3">
        {/* Text, not `number`: a number input shows Arabic digits in Arabic,
            and every amount on the page is written with Western ones. */}
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          value={text}
          onChange={(event) => change(sanitizeMessageCount(event.target.value))}
          onBlur={() => {
            if (count < 1) setText(String(MESSAGE_ESTIMATE.initial))
          }}
          aria-describedby={noteId}
          className="border-input bg-card text-foreground rounded-control focus-visible:ring-ring h-12 w-36 border text-center text-[1.75rem] font-bold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
        />
        <span className="text-muted-foreground text-sm">{t('calc_unit')}</span>
      </div>

      <input
        type="range"
        className="akeed-range mt-2"
        min={MESSAGE_ESTIMATE.min}
        max={MESSAGE_ESTIMATE.max}
        step={MESSAGE_ESTIMATE.step}
        value={sliderValue}
        onChange={(event) => change(event.target.value)}
        aria-label={t('calc_label')}
        aria-valuetext={t('slider_value', {
          count: formatCredits(sliderValue, locale),
        })}
        style={{ '--fill': `${fill}%` } as CSSProperties}
      />
      <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
        <span>{formatCredits(MESSAGE_ESTIMATE.min, locale)}</span>
        <span>{formatCredits(MESSAGE_ESTIMATE.max, locale)}</span>
      </div>

      <dl
        aria-live="polite"
        className={cn(
          'border-border bg-card divide-border rounded-card mt-5 grid border',
          showOwnNumber && 'grid-cols-2 divide-x'
        )}
      >
        {results.map((result) => (
          <div key={result.key} className="min-w-0 px-3 py-3 sm:px-4">
            <dt className="text-muted-foreground text-[0.8125rem] leading-(--leading-body)">
              {result.label}
            </dt>
            <dd className="text-foreground mt-1 text-[clamp(1.25rem,5.5vw,1.75rem)] leading-(--leading-title) font-bold wrap-anywhere tabular-nums">
              <bdi data-testid={`estimate-${result.key}`}>
                {formatBalance(
                  count * result.priceMinor,
                  CREDIT_CURRENCY,
                  locale
                )}
              </bdi>
            </dd>
            <dd className="text-muted-foreground mt-1 text-xs leading-(--leading-body)">
              {result.note}
            </dd>
          </div>
        ))}
      </dl>

      <p
        id={noteId}
        className="text-muted-foreground mt-3 text-xs leading-(--leading-body) text-pretty"
      >
        {t('calc_note', { minimum: getPublicPriceValues(locale).minimum })}
      </p>
    </div>
  )
}
