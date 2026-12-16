import type { MouseEvent } from 'react'
import type { IconSource } from '@shopify/polaris'
import { Badge, Button, InlineStack, Icon, Text } from '@shopify/polaris'
import {
  AlertTriangleIcon,
  CalendarTimeIcon,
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
import {
  isShopifyNoReplyCancellation,
  shopifyStoreOutcome,
} from '../../../../domain/storeOutcome'
import { useStoreOutcomeText } from '../../../../domain/useStoreOutcomeText'
import { PolarisHint } from '@/shared/ui/polaris-hint'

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

/** The row's one status badge, as the table and the messages drawer show it. */
export function RowStatusBadge({ row }: { row: VerificationItem }) {
  const t = useTranslations('dashboard.confirmations.status')
  const view = resolveRowStatus(row, { showStoreCancellation: true })
  return (
    <Badge tone={view.embeddedTone ?? BADGE_TONES[view.kind]}>
      {t(view.badge)}
    </Badge>
  )
}

/** A marker icon beside the badge that explains itself on hover, focus or tap. */
function Marker({
  text,
  source,
  tone,
}: {
  text: string
  source: IconSource
  tone: 'critical' | 'caution' | 'subdued'
}) {
  return (
    <PolarisHint label={text} content={text}>
      <Icon source={source} tone={tone} />
    </PolarisHint>
  )
}

/**
 * One status badge on one line. What happened, when, and Shopify's side of a
 * cancellation are in the badge's tooltip; a failed Shopify cancellation adds
 * an amber warning icon that says why.
 */
export function StatusCell({
  row,
  timeZone,
  layout = 'table',
}: {
  row: VerificationItem
  timeZone: string
  layout?: 'table' | 'card'
}) {
  const t = useTranslations('dashboard.confirmations.status')
  const statusTitle = useStatusTooltip(row, timeZone, {
    showStoreCancellation: true,
  })
  const autoCancel = useAutoCancelMarker(row, timeZone)
  const tChange = useTranslations('dashboard.changeRequest')
  const words = useStoreOutcomeText()
  const outcome = shopifyStoreOutcome(row)
  const tooltip = [
    statusTitle,
    isShopifyNoReplyCancellation(row) ? t('sub.canceledForNoReply') : '',
    words(outcome.line),
  ]
    .filter(Boolean)
    .join('\n')
  const warning = words(outcome.warning)
  const badge = tooltip ? (
    <PolarisHint
      content={<p className="whitespace-pre-line">{tooltip}</p>}
      activatorClassName="rounded-(--p-border-radius-200)"
    >
      <RowStatusBadge row={row} />
    </PolarisHint>
  ) : (
    <RowStatusBadge row={row} />
  )
  return (
    <InlineStack gap="100" blockAlign="center" wrap={false}>
      {layout === 'table' && badge}
      {warning && (
        <Marker text={warning} source={AlertTriangleIcon} tone="caution" />
      )}
      {row.change_request && isAckMissing(row.change_request) && (
        <Marker
          text={tChange('ackMissing')}
          source={AlertTriangleIcon}
          tone="critical"
        />
      )}
      {autoCancel && (
        <Marker
          text={autoCancel.text}
          source={
            autoCancel.marker.key === 'excluded'
              ? ShieldCheckMarkIcon
              : CalendarTimeIcon
          }
          tone={autoCancel.marker.key === 'failed' ? 'caution' : 'subdued'}
        />
      )}
      {layout === 'card' && badge}
    </InlineStack>
  )
}

/**
 * The table's mark for a customer who left orders unconfirmed before: an amber
 * count with the words in the tooltip. Nobody else is marked.
 */
export function CustomerRecordBadge({
  history,
}: {
  history: VerificationItem['customer_history']
}) {
  const view = useCustomerRecordView(history)
  if (!view?.showInList || !view.compact) return null
  const tone = view.kind === 'risk' ? 'warning' : undefined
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
}: {
  row: VerificationItem
  timeZone: string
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
}: {
  row: VerificationItem
  timeZone: string
}) {
  const t = useTranslations('dashboard.table.followUp')
  const { locale } = useLocaleInfo()
  if (!row.follow_up_sent_at) return null

  const sentAtTitle = formatTooltipDateTime(
    row.follow_up_sent_at,
    locale,
    timeZone
  )
  return (
    <span title={sentAtTitle || undefined}>
      <Badge tone="info">{t('sent')}</Badge>
    </span>
  )
}

export function CustomerNameCell({
  name,
  history,
  onOpen,
  orderLabel,
}: {
  name: string | null
  history?: VerificationItem['customer_history']
  /** Opens the order's details, as a tap on a phone card does. */
  onOpen?: () => void
  orderLabel?: string
}) {
  const t = useTranslations('dashboard')
  return (
    <InlineStack gap="200" blockAlign="center" wrap={false}>
      {onOpen ? (
        // A name mixing scripts keeps its own direction inside the cell.
        <bdi className="[&>button]:underline! [&>button]:underline-offset-2">
          <Button
            variant="monochromePlain"
            onClick={onOpen}
            accessibilityLabel={
              orderLabel
                ? `${name ?? t('confirmations.noName')}: ${t('table.actions.viewDetails', { order: orderLabel })}`
                : undefined
            }
          >
            {name ?? t('confirmations.noName')}
          </Button>
        </bdi>
      ) : (
        <Text as="span" variant="bodyMd" tone="subdued">
          {name ? <bdi>{name}</bdi> : t('confirmations.noName')}
        </Text>
      )}
      <CustomerRecordBadge history={history} />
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
