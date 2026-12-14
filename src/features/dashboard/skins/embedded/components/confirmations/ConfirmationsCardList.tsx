import { MessageIndicator } from '@/features/dashboard/components/MessageControls'
import { Text } from '@shopify/polaris'
import { NotificationIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import {
  isNeedsActionRow,
  resolveRowStatus,
} from '../../../../domain/confirmationRowStatus'
import { showsShippingLine } from '../../../../domain/shippingStatus'
import { formatTooltipDateTime } from '../../../../domain/verificationRow'
import { formatDayAndClock } from '../../../../lib/orderDisplay'
import type { VerificationItem } from '../../../../model/dashboard.model'
import {
  OrderCard,
  OrderCardFooter,
  OrderCardHead,
  OrderCardHistory,
  OrderCardLine,
  OrderCardList,
  OrderCardNote,
} from '../shared/OrderCard'
import { OrderNumberLink } from '../shared/OrderNumberLink'
import { ConfirmationRowActions } from './ConfirmationRowActions'
import {
  StatusCell,
  useConfirmationRowView,
  type ConfirmationsListProps,
} from './confirmationRowView'
import { ShippingCardLine } from './ShippingCardLine'
import { isShopifyNoReplyCancellation } from './ShopifyCancellationResult'

type CardProps = Omit<ConfirmationsListProps, 'rows'> & {
  row: VerificationItem
}

/**
 * Statuses that leave the merchant to act or wait. A phone has no hover, so
 * their explanation is written on the card.
 */
const EXPLAINED_ON_CARD: ReadonlySet<string> = new Set([
  'failed',
  'noWhatsApp',
  'blocked',
  'scheduled',
  'confirmedAfterCancel',
])

function StatusNote({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const t = useTranslations('dashboard.confirmations.status')
  const { locale } = useLocaleInfo()
  const view = resolveRowStatus(row, { showStoreCancellation: true })
  const time = formatDayAndClock(view.subTime, locale, timeZone)
  return (
    <>
      {isShopifyNoReplyCancellation(row) && (
        <OrderCardNote>{t('sub.canceledForNoReply')}</OrderCardNote>
      )}
      {view.sub && EXPLAINED_ON_CARD.has(view.badge) && (
        <OrderCardNote>{t(view.sub, { time })}</OrderCardNote>
      )}
    </>
  )
}

function ReminderLine({
  sentAt,
  timeZone,
}: {
  sentAt: string
  timeZone: string
}) {
  const t = useTranslations('dashboard.table.followUp')
  const { locale } = useLocaleInfo()
  return (
    <OrderCardLine
      icon={NotificationIcon}
      title={formatTooltipDateTime(sentAt, locale, timeZone) || undefined}
    >
      <Text as="span" variant="bodySm" tone="subdued">
        {t('sentAt', { time: formatDayAndClock(sentAt, locale, timeZone) })}
      </Text>
    </OrderCardLine>
  )
}

function ConfirmationCard({
  row,
  timeZone,
  canWrite,
  canRetry,
  actingId,
  handlers,
  showShipping,
}: CardProps) {
  const view = useConfirmationRowView(row, timeZone)

  return (
    <OrderCard
      needsAttention={isNeedsActionRow(row)}
      onOpen={() => handlers.onOpenDetails(row)}
    >
      <OrderCardHead
        order={
          <OrderNumberLink
            orderNumber={row.order_number}
            platform={row.platform}
            externalOrderId={row.external_order_id}
            fallback={view.orderLabel}
            variant="bodyLg"
          />
        }
        isTest={row.is_test}
        amount={view.amount}
        isCanceled={view.isCanceled}
        name={view.name}
        phone={view.phone}
        status={<StatusCell row={row} timeZone={timeZone} layout="card" />}
      />
      <StatusNote row={row} timeZone={timeZone} />
      <OrderCardHistory history={row.customer_history} />
      {showShipping && showsShippingLine(row) && (
        <ShippingCardLine row={row} timeZone={timeZone} />
      )}
      {row.follow_up_sent_at && (
        <ReminderLine sentAt={row.follow_up_sent_at} timeZone={timeZone} />
      )}
      <OrderCardFooter
        orderTime={view.orderTime}
        orderTimeTitle={view.orderTimeTitle}
      >
        <div className="flex items-center gap-1">
          <MessageIndicator mobile row={row} onOpen={handlers.onOpenMessages} />
          <ConfirmationRowActions
            row={row}
            orderLabel={view.orderLabel}
            canWrite={canWrite}
            canRetry={canRetry}
            isActing={actingId === row.id}
            handlers={handlers}
            layout="card"
          />
        </div>
      </OrderCardFooter>
    </OrderCard>
  )
}

/**
 * The confirmations list for narrow screens: one card per order. Every action,
 * the WhatsApp link included, sits behind "…" at the end of the card, as in
 * the table.
 */
export function ConfirmationsCardList({
  rows,
  ...cardProps
}: ConfirmationsListProps) {
  return (
    <OrderCardList>
      {rows.map((row) => (
        <ConfirmationCard key={row.id} row={row} {...cardProps} />
      ))}
    </OrderCardList>
  )
}
