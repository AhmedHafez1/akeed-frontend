'use client'

import { Info, type LucideIcon } from 'lucide-react'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { CREDIT_CURRENCY } from '@/shared/config/pricing'
import { formatBalanceParts } from '@/shared/lib/balanceMoney'

interface SendingOptionProps {
  icon: LucideIcon
  title: string
  body: string
  priceMinor: number
  unit: string
  /** A charge the price leaves out. Shown directly under the unit. */
  disclosure?: string
}

/** One number a message can be sent from, and what Akeed charges for it. */
export function SendingOption({
  icon: Icon,
  title,
  body,
  priceMinor,
  unit,
  disclosure,
}: SendingOptionProps) {
  const { locale } = useLocaleInfo()
  const price = formatBalanceParts(priceMinor, CREDIT_CURRENCY, locale)
  const currency = (
    <span className="text-muted-foreground text-base font-semibold">
      {price.currency}
    </span>
  )

  return (
    <li className="border-border grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-4 not-first:border-t sm:flex sm:flex-col sm:items-start sm:py-0 sm:not-first:border-s sm:not-first:border-t-0 sm:not-first:ps-5 sm:first:pe-5">
      <span className="bg-primary-subtle text-primary rounded-card row-span-2 flex size-10 items-center justify-center self-start">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h4 className="text-foreground text-[0.9375rem] leading-(--leading-body) font-bold sm:mt-3">
        {title}
      </h4>
      <p className="text-foreground text-end sm:mt-1 sm:text-start">
        {/* `auto` lets the amount and currency read in the currency's own
            order: Arabic after the digits, a Latin code before them. */}
        <span dir="auto" className="inline-flex items-baseline gap-1">
          {price.currencyFirst && currency}
          <span className="text-4xl leading-(--leading-title) font-bold tabular-nums sm:text-5xl">
            {price.amount}
          </span>
          {!price.currencyFirst && currency}
        </span>
      </p>
      <p className="text-muted-foreground col-span-2 col-start-2 text-end text-xs leading-(--leading-body) sm:text-start sm:text-[0.8125rem]">
        {unit}
      </p>
      {disclosure && (
        <p className="text-foreground col-span-2 col-start-2 my-1 flex items-start gap-1.5 text-[0.8125rem] leading-(--leading-body) font-semibold">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{disclosure}</span>
        </p>
      )}
      <p className="text-muted-foreground col-span-2 col-start-2 text-[0.8125rem] leading-(--leading-body) text-pretty sm:mt-2">
        {body}
      </p>
    </li>
  )
}
