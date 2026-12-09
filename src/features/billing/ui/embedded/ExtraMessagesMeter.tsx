'use client'

import { BlockStack, Divider, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import type { ExtraMessagesView } from '@/features/billing/domain/extraMessages'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'

const NEAR_CAP_PERCENT = 90

/**
 * The header usage panel's second meter: this period's extra messages and
 * spend against the limit. Shown only while extra messages are on.
 */
export function ExtraMessagesMeter({ view }: { view: ExtraMessagesView }) {
  const t = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const cap = view.capMicros ?? view.capLimits?.defaultMicros ?? 0
  const spent = view.period?.micros ?? 0
  const percent = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0
  const label = t('panel.label')
  const usage = t('panel.usage', {
    formatted: format.count(view.period?.count ?? 0).formatted,
    spent: format.money(spent),
    cap: format.money(cap),
  })

  return (
    <BlockStack gap="300">
      <Divider />
      <BlockStack gap="100">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Text as="p" fontWeight="semibold">
            {label}
          </Text>
          <Text as="p" tone="subdued">
            {usage}
          </Text>
        </div>
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          aria-valuetext={usage}
          className="h-[5px] w-full overflow-hidden rounded-full"
          style={{ background: 'var(--p-color-bg-fill-secondary)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${percent}%`,
              background:
                percent >= NEAR_CAP_PERCENT
                  ? 'var(--p-color-bg-fill-critical)'
                  : 'var(--p-color-bg-fill-brand)',
            }}
          />
        </div>
      </BlockStack>
    </BlockStack>
  )
}
