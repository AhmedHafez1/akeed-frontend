'use client'

import type { ReactNode } from 'react'
import { BlockStack, Divider, InlineStack, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import {
  PLAN_NAME_KEYS,
  formatMessageCount,
  planOffer,
} from '@/features/billing/domain/planPresentation'
import type { ShopifyPlanId } from '@/features/billing/domain/shopifyPlans'
import { formatPlanPrice } from '@/shared/lib/money'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'
import { FeatureRow } from './FeatureRow'

interface PlanAllowanceSummaryProps {
  planId: ShopifyPlanId
  name: string
  amount: number
  currencyCode: string
  includedVerifications: number
  /** The plan's own-number messages, shown on Basic. */
  ownNumberIncludedVerifications?: number
  /** The store is offered its own number, so own-number lines show. */
  showsOwnNumber: boolean
  /** Prefix for the name (`-name`) and figures (`-details`) element ids. */
  id?: string
  /** Sits at the end of the name row: a badge, or the card's radio. */
  trailing?: ReactNode
  /** The allowance was set for the store's country. */
  variesByCountry?: boolean
  /** The plan's price per extra message, in USD micro-dollars. */
  extraMessageRateMicros?: number
  /** Between the features and the price, such as why a plan fits. */
  note?: ReactNode
  /** Under the price, such as the card's button. */
  action?: ReactNode
}

/**
 * One plan card's content: the orders it covers each month, what it adds to
 * the plan below it, and its price at the bottom. Fills its card's height so
 * prices line up across a row.
 */
export function PlanAllowanceSummary({
  planId,
  name,
  amount,
  currencyCode,
  includedVerifications,
  ownNumberIncludedVerifications,
  showsOwnNumber,
  id,
  trailing,
  variesByCountry = false,
  extraMessageRateMicros,
  note,
  action,
}: PlanAllowanceSummaryProps) {
  const t = useTranslations('billing.embeddedPlans')
  const tNames = useTranslations('embeddedOnboarding')
  const tExtra = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const offer = planOffer(planId, { showsOwnNumber })
  const itemLabel = (item: string) =>
    item === 'ownNumber'
      ? t('planFeatures.ownNumber', {
          count: formatMessageCount(ownNumberIncludedVerifications ?? 0),
        })
      : t(`planFeatures.${item}`)

  return (
    <div className="flex h-full flex-col gap-4">
      <InlineStack
        align="space-between"
        blockAlign="center"
        gap="200"
        wrap={false}
      >
        <Text as="h3" variant="headingMd" id={id && `${id}-name`}>
          {name}
        </Text>
        {trailing}
      </InlineStack>
      <div id={id && `${id}-details`}>
        <BlockStack gap="400">
          <BlockStack gap="050">
            {/* Lite's figure is exact; the line keeps the cards aligned. */}
            <Text as="p" variant="bodySm" tone="subdued">
              {offer?.exact ? ' ' : t('upTo')}
            </Text>
            <Text as="p" variant="heading2xl">
              <bdi>{formatMessageCount(includedVerifications)}</bdi>
            </Text>
            <Text as="p" tone="subdued">
              {t('orders')}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              {variesByCountry ? t('countryNote') : ' '}
            </Text>
          </BlockStack>
          {offer && (
            <>
              <Divider />
              <BlockStack gap="200">
                {offer.includes && (
                  <Text as="p" variant="bodySm" tone="subdued">
                    {t('planFeatures.plus', {
                      plan: tNames(PLAN_NAME_KEYS[offer.includes]),
                    })}
                  </Text>
                )}
                <ul className="m-0 grid list-none gap-2 p-0">
                  {offer.items.map((item) => (
                    <li key={item}>
                      <FeatureRow feature={itemLabel(item)} />
                    </li>
                  ))}
                </ul>
              </BlockStack>
            </>
          )}
        </BlockStack>
      </div>
      {note}
      <div className="mt-auto">
        <BlockStack gap="300">
          <Divider />
          <InlineStack gap="150" blockAlign="baseline">
            <Text as="p" variant="headingMd">
              <bdi dir="ltr">{formatPlanPrice(amount, currencyCode)}</bdi>
            </Text>
            <Text as="span" tone="subdued">
              {t('perMonth')}
            </Text>
          </InlineStack>
          {extraMessageRateMicros !== undefined && (
            <Text as="p" variant="bodySm" tone="subdued">
              {tExtra('planRate', {
                rate: format.money(extraMessageRateMicros),
              })}
            </Text>
          )}
          {action}
        </BlockStack>
      </div>
    </div>
  )
}
