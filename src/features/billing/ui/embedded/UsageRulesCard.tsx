'use client'

import { BlockStack, Card, Divider, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import { USAGE_RULE_KEYS } from '@/features/billing/domain/planPresentation'

/**
 * How the allowance is counted, renewed and what happens when it runs out.
 * Stores offered COD deposits also read how deposit messages count.
 */
export function UsageRulesCard({
  showDepositRule = false,
}: {
  showDepositRule?: boolean
}) {
  const t = useTranslations('billing.embeddedPlans')
  const rules = [
    ...USAGE_RULE_KEYS.map((key) => ({
      key,
      label: t(`rules.${key}.label`),
      body: t(`rules.${key}.body`),
    })),
    ...(showDepositRule
      ? [
          {
            key: 'deposit',
            label: t('depositRule.label'),
            body: t('depositRule.body'),
          },
        ]
      : []),
  ]

  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          {t('rulesTitle')}
        </Text>
        {rules.map(({ key, label, body }) => (
          <BlockStack key={key} gap="300">
            <Divider />
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <div className="min-w-0 flex-[1_1_11rem]">
                <Text as="h3" variant="headingSm">
                  {label}
                </Text>
              </div>
              <div className="min-w-0 flex-[3_1_20rem]">
                <Text as="p">{body}</Text>
              </div>
            </div>
          </BlockStack>
        ))}
      </BlockStack>
    </Card>
  )
}
