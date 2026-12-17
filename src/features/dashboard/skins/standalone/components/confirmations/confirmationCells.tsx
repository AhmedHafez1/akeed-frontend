'use client'

import type { ReactNode } from 'react'
import {
  Bell,
  BellRing,
  CalendarClock,
  PackageX,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { cn } from '@/shared/lib/utils'
import {
  duplicateOrderLabel,
  resolveRowStatus,
} from '@/features/dashboard/domain/confirmationRowStatus'
import { isAckMissing } from '@/features/dashboard/domain/changeRequestView'
import { remoteStoreOutcome } from '@/features/dashboard/domain/storeOutcome'
import { useStoreOutcomeText } from '@/features/dashboard/domain/useStoreOutcomeText'
import {
  shippingCellKind,
  shippingCellView,
} from '@/features/dashboard/domain/shippingStatus'
import { useShippingTooltip } from '@/features/dashboard/domain/useShippingTooltip'
import {
  formatTooltipDateTime,
  getLastUpdateAt,
} from '@/features/dashboard/domain/verificationRow'
import { useStatusTooltip } from '@/features/dashboard/domain/useStatusTooltip'
import { useAutoCancelMarker } from '@/features/dashboard/domain/useAutoCancelMarker'
import { useCustomerRecordView } from '@/features/dashboard/domain/useCustomerRecordView'
import type { ConfirmationRowActionHandlers } from '@/features/dashboard/domain/confirmationRowActions'
import {
  customerDisplayName,
  formatDayAndClock,
  formatOrderAmount,
  formatOrderNumber,
  formatPhoneInternational,
} from '@/features/dashboard/lib/orderDisplay'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'
import { StatusBadge } from '@/shared/ui/status-badge'
import { HintTrigger } from '@/shared/ui/hint-trigger'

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
    <span
      title={title || undefined}
      className="text-ak-caption text-ink-muted block whitespace-nowrap tabular-nums"
    >
      <bdi>{text}</bdi>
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
    <div className="text-ak-caption text-ink-muted flex flex-wrap items-center justify-between gap-x-3 gap-y-1 tabular-nums">
      <span title={orderTimeTitle || undefined}>
        {t('ordered', { time: orderTime })}
      </span>
      <span title={lastUpdateTitle || undefined}>
        {t('updated', { time: lastUpdate })}
      </span>
    </div>
  )
}

/** The order number, as the link that opens the row's details. */
export function OrderCell({
  orderLabel,
  isTest,
  onOpen,
}: {
  orderLabel: string
  isTest: boolean
  onOpen?: () => void
}) {
  const t = useTranslations('dashboard')
  const tTable = useTranslations('dashboard.standalone.table')
  const label = <bdi dir="ltr">{orderLabel}</bdi>
  return (
    <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={tTable('openDetails', { order: orderLabel })}
          title={orderLabel}
          className="ak-focus text-ak-body text-ink max-w-[10ch] min-w-0 truncate rounded-sm font-semibold tabular-nums underline-offset-4 hover:underline"
        >
          {label}
        </button>
      ) : (
        <span
          title={orderLabel}
          className="text-ak-body text-ink max-w-[10ch] min-w-0 truncate font-semibold tabular-nums"
        >
          {label}
        </span>
      )}
      {isTest && (
        <span className="bg-neutral-soft text-ink-muted text-ak-label inline-flex h-5 items-center rounded-full px-2">
          {t('table.testBadge')}
        </span>
      )}
    </div>
  )
}

/** The row's one status badge, as the table and the messages drawer show it. */
export function RowStatusBadge({ row }: { row: VerificationItem }) {
  const t = useTranslations('dashboard.confirmations.status')
  const view = resolveRowStatus(row)
  return (
    <StatusBadge kind={view.kind} icon={row.change_request ? PackageX : false}>
      {t(view.badge)}
    </StatusBadge>
  )
}

/** A marker icon beside the badge that explains itself on hover, focus or tap. */
function Marker({
  text,
  className,
  children,
}: {
  text: string
  className: string
  children: ReactNode
}) {
  return (
    <HintTrigger
      label={text}
      content={text}
      className={cn('size-6 justify-center rounded-sm', className)}
    >
      {children}
    </HintTrigger>
  )
}

/**
 * One badge on one line, worded by the shared status rules. What happened,
 * when, and the store's side are in the badge's tooltip; a store update that
 * failed adds an amber warning icon that says why.
 */
export function StatusCell({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const tChange = useTranslations('dashboard.changeRequest')
  const statusTitle = useStatusTooltip(row, timeZone)
  const words = useStoreOutcomeText()
  // The badge stays the local result; the store's side never changes it.
  const outcome = remoteStoreOutcome(row)
  const tooltip = [statusTitle, words(outcome.line)].filter(Boolean).join('\n')
  const warning = words(outcome.warning)
  const autoCancel = useAutoCancelMarker(row, timeZone)
  return (
    <div className="flex min-w-0 items-center gap-1">
      {tooltip ? (
        <HintTrigger
          content={<span className="whitespace-pre-line">{tooltip}</span>}
          className="max-w-full min-w-0 rounded-full"
        >
          <RowStatusBadge row={row} />
        </HintTrigger>
      ) : (
        <RowStatusBadge row={row} />
      )}
      {warning && (
        <Marker text={warning} className="text-ak-warning">
          <TriangleAlert aria-hidden="true" className="size-4" />
        </Marker>
      )}
      {row.change_request && isAckMissing(row.change_request) && (
        <Marker text={tChange('ackMissing')} className="text-ak-danger">
          <TriangleAlert aria-hidden="true" className="size-4" />
        </Marker>
      )}
      {autoCancel && (
        <Marker
          text={autoCancel.text}
          className={
            autoCancel.marker.key === 'failed'
              ? 'text-ak-warning'
              : 'text-ink-muted'
          }
        >
          {autoCancel.marker.key === 'excluded' ? (
            <ShieldCheck aria-hidden="true" className="size-3.5" />
          ) : (
            <CalendarClock aria-hidden="true" className="size-3.5" />
          )}
        </Marker>
      )}
    </div>
  )
}

/** The table's Follow-up column: "Sent", with the time in its tooltip. */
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
  /** On a card, "Shipping" goes before the pill: there is no heading. */
  withLabel?: boolean
}) {
  const t = useTranslations('dashboard.shipping')
  const view = shippingCellView(row.shipping)
  const detail = useShippingTooltip(row.shipping, view, timeZone)
  if (!view) return null
  const label = t(`badges.${view.badge}`)
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
      {withLabel && (
        <span className="text-ak-caption text-ink-muted">{t('heading')}</span>
      )}
      <StatusBadge
        kind={shippingCellKind(view)}
        icon={false}
        title={detail || undefined}
      >
        {label}
      </StatusBadge>
      {detail && detail !== label && <span className="sr-only">{detail}</span>}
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
    <div className="flex min-w-0 flex-col items-start gap-1">
      <StatusBadge kind="pending" icon={false} title={sentAtTitle || undefined}>
        {t('sent')}
      </StatusBadge>
    </div>
  )
}

/**
 * The card's explanation under the status badge: when the reminder went out,
 * or else the status's own sub-line ("Confirmed manually", "Sends 6:40 AM",
 * why a message failed). A confirm after Akeed canceled the order outranks
 * the reminder, since it is why the order needs the merchant. Nothing when
 * there is nothing to add.
 */
export function StatusNote({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const tStatus = useTranslations('dashboard.confirmations.status')
  const tFollowUp = useTranslations('dashboard.table.followUp')
  const { locale } = useLocaleInfo()

  if (row.action_reason === 'late_reply_after_auto_cancel') {
    return <StatusSubLine row={row} timeZone={timeZone} />
  }

  if (row.follow_up_sent_at) {
    const sentAt = formatDayAndClock(row.follow_up_sent_at, locale, timeZone)
    return (
      <p
        title={
          formatTooltipDateTime(row.follow_up_sent_at, locale, timeZone) ||
          undefined
        }
        className="text-ak-caption text-ink-muted flex min-w-0 items-center gap-1.5"
      >
        <BellRing aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">
          {tFollowUp('sentAt', { time: sentAt })}
        </span>
      </p>
    )
  }

  if (row.follow_up_scheduled_for) {
    const dueAt = formatDayAndClock(
      row.follow_up_scheduled_for,
      locale,
      timeZone
    )
    return (
      <p
        title={
          formatTooltipDateTime(
            row.follow_up_scheduled_for,
            locale,
            timeZone
          ) || undefined
        }
        className="text-ak-caption text-ink-muted flex min-w-0 items-center gap-1.5"
      >
        <Bell aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">
          {tStatus('tooltip.reminderAt', { time: dueAt })}
        </span>
      </p>
    )
  }

  return <StatusSubLine row={row} timeZone={timeZone} />
}

/**
 * How the status came about, in a few words under the badge: "Confirmed
 * manually", "After reminder", "By the customer". Nothing when the badge
 * already says it all.
 */
export function StatusSubLine({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const t = useTranslations('dashboard.confirmations.status')
  const { locale } = useLocaleInfo()
  const view = resolveRowStatus(row)
  if (!view.sub) return null
  const time = view.subTime
    ? formatDayAndClock(view.subTime, locale, timeZone)
    : ''
  return (
    <p className="text-ak-caption text-ink-muted truncate">
      {t(view.sub, {
        time,
        order: duplicateOrderLabel(row) ?? t('duplicateFallback'),
      })}
    </p>
  )
}

/**
 * The customer's track record with this merchant as one small chip: a repeat
 * buyer, or one who has left orders unconfirmed before (amber). A first-time
 * buyer gets no chip, so the list stays quiet.
 *
 * `compact` is the table's form: only a customer who left orders
 * unconfirmed is marked, as a count beside the name on the row's one line,
 * with the words in the tooltip.
 */
export function CustomerRecordChip({
  history,
  compact = false,
}: {
  history: VerificationItem['customer_history']
  compact?: boolean
}) {
  const view = useCustomerRecordView(history)
  if (!view?.showInList) return null
  if (compact && !view.compact) return null
  return (
    <span
      title={compact ? `${view.label} — ${view.summary}` : view.summary}
      className={cn(
        'text-ak-label inline-flex h-5 max-w-full items-center gap-1 rounded-full px-2',
        compact && 'shrink-0',
        view.kind === 'risk'
          ? 'bg-ak-warning-soft text-ak-warning'
          : 'bg-neutral-soft text-ink-muted'
      )}
    >
      {compact ? (
        <>
          <TriangleAlert aria-hidden="true" className="size-3" />
          <bdi dir="ltr" aria-hidden="true" className="tabular-nums">
            {view.compact}
          </bdi>
          <span className="sr-only">{view.label}</span>
        </>
      ) : (
        <span className="truncate">{view.label}</span>
      )}
    </span>
  )
}

/**
 * Avatar, the name, and the phone under it on one line — or the phone
 * standing in for the name with "No name" below.
 */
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
  const phoneText = (
    <bdi dir="ltr" className="tabular-nums">
      {phone || t('table.noPhone')}
    </bdi>
  )
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="min-w-0">
        <p className="text-ak-body text-ink truncate font-medium">
          {name ? <bdi>{name}</bdi> : phoneText}
        </p>
        <p className="text-ak-caption text-ink-muted whitespace-nowrap">
          {name ? phoneText : t('confirmations.noName')}
        </p>
        <div className="mt-1 empty:hidden">
          <CustomerRecordChip history={history} />
        </div>
      </div>
    </div>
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
    <div className="flex min-w-0 items-center gap-2">
      <span className="text-ak-body text-ink-muted block min-w-0 truncate">
        {name ? <bdi>{name}</bdi> : t('confirmations.noName')}
      </span>
      <CustomerRecordChip history={history} compact />
    </div>
  )
}

export function PhoneCell({ phone }: { phone: string }) {
  const t = useTranslations('dashboard')
  return (
    <span className="text-ak-caption text-ink block max-w-full truncate font-semibold whitespace-nowrap">
      <bdi dir="ltr" className="tabular-nums">
        {phone || t('table.noPhone')}
      </bdi>
    </span>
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
    <span
      className={cn(
        'text-ak-body font-semibold whitespace-nowrap tabular-nums',
        isCanceled ? 'line-through' : null,
        'text-ink-muted'
      )}
    >
      <bdi dir="ltr">{amount}</bdi>
    </span>
  )
}
