import { Badge, BlockStack, InlineStack, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'

const tones = {
  pending: 'info',
  verified: 'success',
  failed: 'warning',
  stopped: undefined,
} as const

const reasons = {
  paid: 'paid',
  fulfilled: 'fulfilled',
  fulfillment_in_progress: 'fulfilled',
  not_cod: 'notCod',
  status_not_writable: 'unavailable',
  order_not_found: 'unavailable',
  connection_incomplete: 'connection',
  credentials_rejected: 'connection',
  source_unavailable: 'unavailable',
  remote_rejected: 'rejected',
  platform_confirmation_timeout: 'unverified',
  setting_changed: 'settingChanged',
} as const

export function CustomerCancellationResult({
  result,
  detailed = false,
}: {
  result: VerificationItem['customer_cancellation']
  detailed?: boolean
}) {
  const t = useTranslations('customerCancellation')
  if (!result) return null
  const reason =
    result.reason && Object.hasOwn(reasons, result.reason)
      ? reasons[result.reason as keyof typeof reasons]
      : 'unavailable'

  return (
    <BlockStack gap="100">
      <InlineStack gap="200" blockAlign="center">
        {detailed && <Text as="span">{t('resultLabel')}</Text>}
        <Badge tone={tones[result.status]}>
          {t(`status.${result.status}`)}
        </Badge>
      </InlineStack>
      {detailed &&
        (result.status === 'failed' || result.status === 'stopped') && (
          <Text as="p" tone="subdued">
            {t(`reasons.${reason}`)}
          </Text>
        )}
    </BlockStack>
  )
}
