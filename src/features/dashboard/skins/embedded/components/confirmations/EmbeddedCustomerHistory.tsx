'use client'

import type { ComponentProps } from 'react'
import {
  Badge,
  BlockStack,
  Box,
  Icon,
  InlineGrid,
  InlineStack,
  Text,
} from '@shopify/polaris'
import { StoreIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import type { CustomerRecordKind } from '../../../../domain/customerRecord'
import { useCustomerRecordView } from '../../../../domain/useCustomerRecordView'
import type { CustomerHistory } from '../../../../model/dashboard.model'
import styles from './EmbeddedCustomerHistory.module.css'

type BadgeProps = ComponentProps<typeof Badge>

const BADGE_TONE: Record<CustomerRecordKind, BadgeProps['tone']> = {
  risk: 'critical',
  trusted: 'success',
  new: undefined,
  returning: undefined,
}

/**
 * The customer's verdict beside their name: High risk or Trusted, as a word
 * so it never rests on colour. Anyone else gets nothing. Not a control:
 * the row or card opens the details with the counts.
 */
export function CustomerRecordBadge({
  history,
}: {
  history: CustomerHistory | null | undefined
}) {
  const t = useTranslations('dashboard.confirmations.customer')
  const view = useCustomerRecordView(history)
  if (!view?.showInList) return null
  return (
    <span title={view.summary} className={styles.badge}>
      <Badge
        tone={BADGE_TONE[view.kind]}
        toneAndProgressLabelOverride={t('heading')}
      >
        {view.label}
      </Badge>
    </span>
  )
}

/**
 * The customer's record in the order details: the verdict, how many other
 * orders they confirmed, a bar and the three counts behind it, and whether
 * other Akeed stores are included. The bar only repeats the counts written
 * under it, so it is hidden from screen readers.
 */
export function EmbeddedCustomerHistory({
  history,
}: {
  history: CustomerHistory | null | undefined
}) {
  const t = useTranslations('dashboard.confirmations.customer')
  const view = useCustomerRecordView(history)
  if (!view) return null
  return (
    <Box
      padding="300"
      borderRadius="200"
      borderWidth="025"
      borderColor="border"
    >
      <BlockStack gap="300">
        <InlineStack
          align="space-between"
          blockAlign="center"
          gap="200"
          wrap={false}
        >
          <Text as="h3" variant="headingSm">
            {t('heading')}
          </Text>
          <Badge tone={BADGE_TONE[view.kind]}>{view.label}</Badge>
        </InlineStack>

        {view.headline && (
          <Text as="p" variant="bodyMd" tone="subdued">
            {view.headline((chunks) => (
              <Text as="span" variant="headingMd" tone="base">
                {chunks}
              </Text>
            ))}
          </Text>
        )}

        {view.parts.length > 0 && (
          <>
            <div aria-hidden="true" className={styles.bar}>
              {view.parts
                .filter((part) => part.percent > 0)
                .map((part) => (
                  <span
                    key={part.key}
                    data-part={part.key}
                    className={styles.fill}
                    style={{ width: `${part.percent}%` }}
                  />
                ))}
            </div>
            <InlineGrid columns={3} gap="200">
              {view.parts.map((part) => (
                <BlockStack key={part.key} gap="050">
                  <InlineStack gap="100" blockAlign="center" wrap={false}>
                    <span
                      aria-hidden="true"
                      data-part={part.key}
                      className={styles.swatch}
                    />
                    <Text as="span" variant="bodySm" tone="subdued">
                      {part.label}
                    </Text>
                  </InlineStack>
                  <Text as="span" variant="headingMd">
                    <bdi dir="ltr">{part.count}</bdi>
                  </Text>
                </BlockStack>
              ))}
            </InlineGrid>
          </>
        )}

        {view.hint && (
          <Text as="p" variant="bodySm" tone="subdued">
            {view.hint}
          </Text>
        )}

        {view.otherStores && (
          <Box
            borderBlockStartWidth="025"
            borderColor="border"
            paddingBlockStart="300"
          >
            <InlineStack gap="100" blockAlign="center" wrap={false}>
              <span aria-hidden="true">
                <Icon source={StoreIcon} tone="subdued" />
              </span>
              <Text as="span" variant="bodySm" tone="subdued">
                {view.otherStores}
              </Text>
            </InlineStack>
          </Box>
        )}
      </BlockStack>
    </Box>
  )
}
