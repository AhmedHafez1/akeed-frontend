'use client'

import { Badge, BlockStack, Box, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import { useCustomerRecordView } from '../../../../domain/useCustomerRecordView'
import type { CustomerHistory } from '../../../../model/dashboard.model'
import styles from './EmbeddedCustomerHistory.module.css'

type Props = { history: CustomerHistory | null | undefined }

export function CustomerRecordBadge({ history }: Props) {
  const t = useTranslations('dashboard.confirmations.customer')
  const view = useCustomerRecordView(history)
  if (!view?.label) return null
  return (
    <span title={view.summary} className={styles.badge}>
      <Badge
        tone={view.kind === 'risky' ? 'warning' : 'success'}
        toneAndProgressLabelOverride={t('heading')}
      >
        {view.label}
      </Badge>
    </span>
  )
}

export function EmbeddedCustomerHistory({ history }: Props) {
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
      <BlockStack gap="100">
        <Text as="h3" variant="headingSm">
          {t('heading')}
        </Text>
        <Text as="p" variant="headingLg">
          {view.headline}
        </Text>
        {view.otherStores && (
          <Text as="p" tone="subdued">
            {view.otherStores}
          </Text>
        )}
      </BlockStack>
    </Box>
  )
}
