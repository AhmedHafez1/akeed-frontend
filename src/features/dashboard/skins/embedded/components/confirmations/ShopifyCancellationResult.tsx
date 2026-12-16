import { Badge, BlockStack, InlineStack, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import {
  shopifyCancellationResult,
  type ShopifyCancellationVerification,
} from '@/features/dashboard/domain/storeOutcome'

export { isShopifyNoReplyCancellation } from '@/features/dashboard/domain/storeOutcome'

const tones = {
  pending: 'info',
  verified: 'success',
  failed: 'warning',
  stopped: undefined,
} as const

/** The details view's line on Shopify's side of a cancellation. */
export function ShopifyCancellationResult({
  verification,
  detailed = false,
}: {
  verification: ShopifyCancellationVerification
  detailed?: boolean
}) {
  const t = useTranslations('customerCancellation')
  const result = shopifyCancellationResult(verification)
  if (!result) return null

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
            {t(`reasons.${result.reason}`)}
          </Text>
        )}
    </BlockStack>
  )
}
