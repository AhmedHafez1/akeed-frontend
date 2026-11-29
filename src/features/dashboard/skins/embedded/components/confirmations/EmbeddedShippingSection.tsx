import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Icon,
  InlineGrid,
  InlineStack,
  Link,
  Text,
} from '@shopify/polaris'
import { CheckIcon, PhoneIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import type { ShippingDeliveryBadge } from '@/features/dashboard/domain/shippingStatus'
import { useShippingDetails } from '@/features/dashboard/domain/useShippingDetails'
import { useShippingResolve } from '@/features/dashboard/domain/useShippingResolve'
import { formatTooltipDateTime } from '@/features/dashboard/domain/verificationRow'
import { customerContact } from '@/features/dashboard/lib/customerContact'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'

const TONES: Record<
  ShippingDeliveryBadge,
  'info' | 'attention' | 'critical' | undefined
> = {
  sent: 'info',
  undeliverable: 'attention',
  failedToSend: 'critical',
  notSent: undefined,
}

function Fact({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <BlockStack gap="050">
      <Text as="span" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <div>{children}</div>
    </BlockStack>
  )
}

function OpenRequestBanner({
  verification,
  text,
  canAct,
}: {
  verification: VerificationItem
  text: string
  canAct: boolean
}) {
  const t = useTranslations('dashboard.shipping')
  const { shopify } = useAkeedMode()
  const { resolve, pendingId } = useShippingResolve({
    onDone: (message) => shopify?.toast.show(message),
    onError: (message) => shopify?.toast.show(message, { isError: true }),
  })
  const isDeliveryRequest = verification.action_reason === 'delivery_request'
  const contact = isDeliveryRequest
    ? customerContact(verification.customer_phone)
    : null
  const loading = pendingId === verification.id
  const markHandled = () => void resolve(verification.id)
  return (
    <Banner
      tone="warning"
      action={
        canAct && !isDeliveryRequest
          ? {
              content: t('markDone'),
              loading,
              onAction: markHandled,
            }
          : undefined
      }
    >
      {isDeliveryRequest ? (
        <>
          <strong>{text}</strong>
          {!contact && <p>{t('shopify.noDialableNumber')}</p>}
          {canAct && contact && <p>{t('shopify.contactHint')}</p>}
          {(canAct || contact) && (
            <Box paddingBlockStart="200">
              <InlineStack align="start" gap="200">
                {contact && (
                  <Button
                    icon={PhoneIcon}
                    url={contact.callUrl}
                    accessibilityLabel={t('shopify.callCustomer')}
                  >
                    {t('shopify.call')}
                  </Button>
                )}
                {canAct && (
                  <Button loading={loading} onClick={markHandled}>
                    {t('shopify.markHandled')}
                  </Button>
                )}
              </InlineStack>
            </Box>
          )}
        </>
      ) : (
        <p>
          {text} {canAct ? t('details.contactHint') : null}
        </p>
      )}
    </Banner>
  )
}

/**
 * The order's Shipped message: why it was sent, its status or why it was not
 * sent, tracking and the customer's reply. Contact and resolution are
 * separate actions.
 */
export function EmbeddedShippingSection({
  verification,
  timeZone,
  canAct,
}: {
  verification: VerificationItem
  timeZone: string
  canAct: boolean
}) {
  const t = useTranslations('dashboard.shipping')
  const { locale } = useLocaleInfo()
  const shipping = verification.shipping
  const view = useShippingDetails(
    shipping,
    verification.action_reason,
    timeZone
  )
  if (!view || !shipping) return null
  const reply =
    shipping.customer_reply === 'address'
      ? t('shopify.replyAddress')
      : shipping.customer_reply === 'reschedule'
        ? t('shopify.replyUnavailable')
        : view.reply
  const replyTime = formatTooltipDateTime(
    shipping.customer_replied_at,
    locale,
    timeZone
  )
  const handledTime = formatTooltipDateTime(
    shipping.resolved_at,
    locale,
    timeZone
  )
  const isDeliveryReply =
    shipping.customer_reply === 'address' ||
    shipping.customer_reply === 'reschedule'
  const isRead = shipping.status === 'read'

  return (
    <BlockStack gap="300">
      <Text as="h3" variant="headingSm">
        {t('details.title')}
      </Text>
      {view.open && !shipping.resolved_at && (
        <OpenRequestBanner
          verification={verification}
          text={
            verification.action_reason === 'delivery_request'
              ? (reply ?? view.open)
              : view.open
          }
          canAct={canAct}
        />
      )}
      <InlineGrid columns={{ xs: 1, sm: 2 }} gap="400">
        <Fact label={t('details.trigger')}>
          <Text as="p" variant="bodyMd">
            <bdi>{view.trigger}</bdi>
          </Text>
        </Fact>
        <Fact label={t('details.statusLabel')}>
          <BlockStack gap="100" inlineAlign="start">
            <Badge tone={view.badge ? TONES[view.badge] : undefined}>
              {isRead ? t('shopify.whatsappRead') : view.status}
            </Badge>
            {!isRead && (
              <Text as="p" variant="bodySm" tone="subdued">
                {view.reason ?? view.time}
              </Text>
            )}
          </BlockStack>
        </Fact>
        {view.tracking && (
          <Fact label={t('details.tracking')}>
            <InlineStack gap="200" blockAlign="center">
              {view.tracking.number && (
                <Text as="span" variant="bodyMd">
                  <bdi dir="ltr">{view.tracking.number}</bdi>
                </Text>
              )}
              {view.tracking.url && (
                <Link url={view.tracking.url} target="_blank">
                  {t('details.track')}
                </Link>
              )}
            </InlineStack>
          </Fact>
        )}
        {reply && (
          <Fact label={t('details.reply')}>
            <Text as="p" variant="bodyMd" fontWeight="semibold">
              {reply}
            </Text>
            {replyTime && shipping.customer_replied_at && (
              <Text as="p" variant="bodySm" tone="subdued">
                <time dateTime={shipping.customer_replied_at}>{replyTime}</time>
              </Text>
            )}
          </Fact>
        )}
      </InlineGrid>
      {view.resolved && (
        <InlineStack gap="100" blockAlign="center" wrap={false}>
          <span aria-hidden="true">
            <Icon source={CheckIcon} tone="success" />
          </span>
          <Text as="p" variant="bodySm" tone="subdued">
            {isDeliveryReply && handledTime
              ? t('shopify.handledAt', { time: handledTime })
              : view.resolved}
          </Text>
        </InlineStack>
      )}
    </BlockStack>
  )
}
