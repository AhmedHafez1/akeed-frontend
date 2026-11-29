import type { MouseEvent } from 'react'
import { Badge, BlockStack, InlineStack, Icon, Text } from '@shopify/polaris'
import {
  AlertTriangleIcon,
  CalendarTimeIcon,
  NotificationIcon,
  ShieldCheckMarkIcon,
} from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import {
  resolveRowStatus,
  type RowStatusKind,
} from '../../../../domain/confirmationRowStatus'
import {
  formatTooltipDateTime,
  getLastUpdateAt,
} from '../../../../domain/verificationRow'
import { useStatusTooltip } from '../../../../domain/useStatusTooltip'
import { useAutoCancelMarker } from '../../../../domain/useAutoCancelMarker'
import { useCustomerRecordView } from '../../../../domain/useCustomerRecordView'
import { isAckMissing } from '../../../../domain/changeRequestView'
import {
  shippingCellKind,
  shippingCellView,
} from '../../../../domain/shippingStatus'
import { useShippingTooltip } from '../../../../domain/useShippingTooltip'
import {
  customerDisplayName,
  formatDayAndClock,
  formatOrderAmount,
  formatOrderNumber,
  formatPhoneInternational,
} from '../../../../lib/orderDisplay'
import type { VerificationItem } from '../../../../model/dashboard.model'
import type { ConfirmationRowActionHandlers } from './ConfirmationRowActions'

/** What the table and the card list both take. */
export interface ConfirmationsListProps {
  rows: VerificationItem[]
  timeZone: string
  canWrite: boolean
  canRetry: boolean
  actingId: string | null
  handlers: ConfirmationRowActionHandlers & {
    onOpenDetails: (row: VerificationItem) => void
  }
  /** The Shipping column: only while the store has the feature on. */
  showShipping?: boolean
}

/**
 * Each status kind wears the same colour family as the standalone
 * `StatusBadge` (words only in both), so the two modes read alike.
 */
export const BADGE_TONES: Record<
  RowStatusKind,
  'info' | 'warning' | 'attention' | 'success' | 'critical' | undefined
> = {
  pending: 'info',
  needsAction: 'warning',
  confirmed: 'success',
  canceled: 'critical',
  failed: 'critical',
  scheduled: undefined,
  noWhatsApp: 'attention',
}

/** The row's display values, derived once for the table and the cards. */
export function useConfirmationRowView(
  row: VerificationItem,
  timeZone: string
) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const lastUpdateAt = getLastUpdateAt(row)
  return {
    name: customerDisplayName(row.customer_name),
    phone: formatPhoneInternational(row.customer_phone),
    orderLabel:
      formatOrderNumber(row.order_number) ??
      `${t('table.orderFallbackPrefix')} ${row.order_id.slice(0, 8)}`,
    amount: formatOrderAmount(row.total_price, row.currency, locale),
    isCanceled: row.status === 'canceled',
    orderTime: formatDayAndClock(row.created_at, locale, timeZone),
    orderTimeTitle: formatTooltipDateTime(row.created_at, locale, timeZone),
    lastUpdate: formatDayAndClock(lastUpdateAt, locale, timeZone),
    lastUpdateTitle: formatTooltipDateTime(lastUpdateAt, locale, timeZone),
  }
}

/** A day and clock time on one line, with the full date on hover. */
export function DateTimeCell({ text, title }: { text: string; title: string }) {
  return (
    <span title={title || undefined}>
      <Text as="span" variant="bodySm" tone="subdued">
        <bdi>{text}</bdi>
      </Text>
    </span>
  )
}

/** The card's line of times: when the order came in, and its last change. */
export function CardTimes({
  orderTime,
  orderTimeTitle,
  lastUpdate,
  lastUpdateTitle,
}: {
  orderTime: string
  orderTimeTitle: string
  lastUpdate: string
  lastUpdateTitle: string
}) {
  const t = useTranslations('dashboard.confirmations.card')
  return (
    <InlineStack align="space-between" blockAlign="center" gap="200">
      <span title={orderTimeTitle || undefined}>
        <Text as="span" variant="bodySm" tone="subdued">
          {t('ordered', { time: orderTime })}
        </Text>
      </span>
      <span title={lastUpdateTitle || undefined}>
        <Text as="span" variant="bodySm" tone="subdued">
          {t('updated', { time: lastUpdate })}
        </Text>
      </span>
    </InlineStack>
  )
}

/**
 * A phone card's times, "Updated" always under "Ordered". Block wrappers keep
 * each line at the small text's own line height.
 */
export function StackedCardTimes({
  orderTime,
  orderTimeTitle,
  lastUpdate,
  lastUpdateTitle,
}: {
  orderTime: string
  orderTimeTitle: string
  lastUpdate: string
  lastUpdateTitle: string
}) {
  const t = useTranslations('dashboard.confirmations.card')
  return (
    <BlockStack gap="050">
      <div title={orderTimeTitle || undefined}>
        <Text as="p" variant="bodySm" tone="subdued">
          {t('ordered', { time: orderTime })}
        </Text>
      </div>
      <div title={lastUpdateTitle || undefined}>
        <Text as="p" variant="bodySm" tone="subdued">
          {t('updated', { time: lastUpdate })}
        </Text>
      </div>
    </BlockStack>
  )
}

/**
 * Whether a click on a phone card came from one of its own links or buttons,
 * or from its portalled "…" sheet (React bubbles those through the card
 * though they are not on it). Only other clicks open the card.
 */
export function isCardControlClick(event: MouseEvent<HTMLElement>) {
  const target = event.target as HTMLElement
  return (
    !event.currentTarget.contains(target) ||
    target.closest('a, button') !== null
  )
}

export function StatusCell({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const t = useTranslations('dashboard.confirmations.status')
  const view = resolveRowStatus(row, { showStoreCancellation: true })
  const statusTitle = useStatusTooltip(row, timeZone, {
    showStoreCancellation: true,
  })
  const autoCancel = useAutoCancelMarker(row, timeZone)
  const tChange = useTranslations('dashboard.changeRequest')
  return (
    <InlineStack gap="100" blockAlign="center" wrap={false}>
      <span title={statusTitle}>
        <Badge tone={BADGE_TONES[view.kind]}>{t(view.badge)}</Badge>
      </span>
      {row.change_request && isAckMissing(row.change_request) && (
        <span
          role="img"
          aria-label={tChange('ackMissing')}
          title={tChange('ackMissing')}
        >
          <Icon source={AlertTriangleIcon} tone="critical" />
        </span>
      )}
      {autoCancel && (
        <span role="img" aria-label={autoCancel.text} title={autoCancel.text}>
          <Icon
            source={
              autoCancel.marker.key === 'excluded'
                ? ShieldCheckMarkIcon
                : CalendarTimeIcon
            }
            tone={autoCancel.marker.key === 'failed' ? 'caution' : 'subdued'}
          />
        </span>
      )}
    </InlineStack>
  )
}

/**
 * The customer's track record as one small badge: a repeat buyer, or one who
 * has left orders unconfirmed before (amber). A first-time buyer gets none.
 */
export function CustomerRecordBadge({
  history,
  compact = false,
}: {
  history: VerificationItem['customer_history']
  /**
   * The table's form: only a customer who left orders unconfirmed is marked,
   * as a count with the words in the tooltip.
   */
  compact?: boolean
}) {
  const view = useCustomerRecordView(history)
  if (!view?.showInList) return null
  const tone = view.kind === 'risk' ? 'warning' : undefined
  if (!compact) {
    return (
      <span title={view.summary}>
        <Badge tone={tone}>{view.label}</Badge>
      </span>
    )
  }
  if (!view.compact) return null
  return (
    <span title={`${view.label} — ${view.summary}`}>
      <Badge tone={tone} toneAndProgressLabelOverride={view.label}>
        {view.compact}
      </Badge>
    </span>
  )
}

/**
 * The one-line Shipping cell: the customer's reply (greyed once marked
 * done), Sent, or why the Shipped message did not go out, with the detail on
 * hover and to screen readers; or nothing.
 */
export function ShippingCell({
  row,
  timeZone,
  withLabel = false,
}: {
  row: VerificationItem
  timeZone: string
  /** On a card, "Shipping" goes before the badge: there is no heading. */
  withLabel?: boolean
}) {
  const t = useTranslations('dashboard.shipping')
  const view = shippingCellView(row.shipping)
  const isDeliveryRequest =
    view?.badge === 'notAvailable' || view?.badge === 'changeAddress'
  const label = isDeliveryRequest ? t(`shopify.${view.badge}`) : undefined
  const detail = useShippingTooltip(row.shipping, view, timeZone, label)
  if (!view) return null
  const badgeText = label ?? t(`badges.${view.badge}`)
  return (
    <span
      title={detail || undefined}
      className={
        isDeliveryRequest
          ? 'inline-flex flex-wrap items-center gap-1 whitespace-normal'
          : 'inline-flex items-center gap-1 whitespace-nowrap'
      }
    >
      {withLabel && (
        <Text as="span" variant="bodySm" tone="subdued">
          {t('heading')}
        </Text>
      )}
      <Badge tone={BADGE_TONES[shippingCellKind(view)]}>{badgeText}</Badge>
      {detail && detail !== badgeText && (
        <span className="sr-only">{detail}</span>
      )}
    </span>
  )
}

export function FollowUpCell({
  row,
  timeZone,
  showTime = false,
}: {
  row: VerificationItem
  timeZone: string
  showTime?: boolean
}) {
  const t = useTranslations('dashboard.table.followUp')
  const { locale } = useLocaleInfo()
  if (!row.follow_up_sent_at) return null

  const sentAt = formatDayAndClock(row.follow_up_sent_at, locale, timeZone)
  const sentAtTitle = formatTooltipDateTime(
    row.follow_up_sent_at,
    locale,
    timeZone
  )
  // On a card a lone "Sent" says nothing; spell out what went out and when.
  if (showTime) {
    return (
      <span title={sentAtTitle || undefined}>
        <InlineStack gap="100" blockAlign="center" wrap={false}>
          <span>
            <Icon source={NotificationIcon} tone="subdued" />
          </span>
          <Text as="span" variant="bodySm" tone="subdued">
            {t('sentAt', { time: sentAt })}
          </Text>
        </InlineStack>
      </span>
    )
  }
  return (
    <span title={sentAtTitle || undefined}>
      <Badge tone="info">{t('sent')}</Badge>
    </span>
  )
}

/** The name, or the phone standing in for it with "بدون اسم" below. */
export function CustomerCell({
  name,
  phone,
  history,
}: {
  name: string | null
  phone: string
  history?: VerificationItem['customer_history']
}) {
  const t = useTranslations('dashboard')
  const phoneText = <bdi dir="ltr">{phone || t('table.noPhone')}</bdi>
  return (
    <BlockStack gap="050">
      <Text as="span" variant="bodyMd" fontWeight="semibold">
        {name ?? phoneText}
      </Text>
      <Text as="span" variant="bodySm" tone="subdued">
        {name ? phoneText : t('confirmations.noName')}
      </Text>
      <CustomerRecordBadge history={history} />
    </BlockStack>
  )
}

export function CustomerNameCell({
  name,
  history,
}: {
  name: string | null
  history?: VerificationItem['customer_history']
}) {
  const t = useTranslations('dashboard')
  return (
    <InlineStack gap="200" blockAlign="center" wrap={false}>
      <Text as="span" variant="bodyMd" tone="subdued">
        {name ? <bdi>{name}</bdi> : t('confirmations.noName')}
      </Text>
      <CustomerRecordBadge history={history} compact />
    </InlineStack>
  )
}

export function PhoneCell({ phone }: { phone: string }) {
  const t = useTranslations('dashboard')
  return (
    <Text as="span" variant="bodySm" fontWeight="semibold" truncate>
      <bdi dir="ltr">{phone || t('table.noPhone')}</bdi>
    </Text>
  )
}

export function AmountText({
  amount,
  isCanceled,
}: {
  amount: string
  isCanceled: boolean
}) {
  return (
    <Text
      as="span"
      variant="bodyMd"
      fontWeight="semibold"
      tone={isCanceled ? 'subdued' : undefined}
      textDecorationLine={isCanceled ? 'line-through' : undefined}
    >
      <bdi dir="ltr">{amount}</bdi>
    </Text>
  )
}
