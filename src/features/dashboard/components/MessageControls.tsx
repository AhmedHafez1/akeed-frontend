'use client'

import { useTranslations } from 'next-intl'
import { MessageCircle, X } from 'lucide-react'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import type { VerificationItem } from '../model/dashboard.model'
import type { useMessageFilter } from '../domain/useCustomerMessages'
import { formatCount, formatOrderNumber } from '../lib/orderDisplay'

type Filter = ReturnType<ReturnType<typeof useMessageFilter>['controls']>

export function MessageIndicator({
  row,
  onOpen,
  mobile = false,
  details = false,
}: {
  row: VerificationItem
  onOpen?: (row: VerificationItem) => void
  mobile?: boolean
  details?: boolean
}) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const counts = row.customer_messages
  if (!counts?.count || !onOpen)
    return details ? null : (
      <span
        className={
          'text-ink-muted inline-flex items-center justify-center ' +
          (mobile ? 'h-9 min-w-11' : 'h-8 min-w-12')
        }
      >
        —
      </span>
    )
  const unread = counts.unread_count > 0
  const count = formatCount(counts.count, locale)
  const label = t('customerMessages.counts', {
    order: formatOrderNumber(row.order_number) ?? '',
    total: count,
    unread: formatCount(counts.unread_count, locale),
  })
  return (
    <button
      type="button"
      data-message-entry={row.id}
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      className={
        'ak-focus inline-flex shrink-0 items-center justify-center gap-1 rounded-lg px-1.5 text-sm tabular-nums focus-visible:outline-2 ' +
        // On a phone card it is 36px so it stays under the footer's
        // divider; the invisible layer keeps a 44px touch area.
        (mobile
          ? "relative h-9 min-w-11 after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] "
          : 'h-8 min-w-12 ') +
        (unread
          ? 'bg-unread-soft text-unread hover:bg-unread-line/60 font-semibold'
          : 'text-ink-muted font-medium hover:bg-current/5')
      }
      onClick={(e) => {
        e.stopPropagation()
        onOpen(row)
      }}
    >
      <span className="relative inline-flex">
        <MessageCircle className="size-4" aria-hidden />
        {unread && (
          <span
            aria-hidden
            className="bg-unread ring-unread-soft absolute -end-0.5 -top-0.5 size-1.5 rounded-full ring-2"
          />
        )}
      </span>
      {count}
    </button>
  )
}

/**
 * The toolbar's "Customer messages" filter toggle, 36px like the other
 * header controls. Blue only while something is unread; the counter is
 * hidden at zero so the button reads as a plain, enabled control.
 */
export function MessageHeader({
  filter: { mode, change, summary },
  appearance,
  labelClassName,
}: {
  filter: Filter
  /** Skin-specific box styling (radius, border), so heights line up. */
  appearance?: string
  /** Classes for the visible words, e.g. hidden on a phone (the button keeps its accessible name). */
  labelClassName?: string
}) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const count = summary.data?.unread_count
  const unread = !summary.isError && !!count
  const label = summary.isError
    ? t('customerMessages.error')
    : t('customerMessages.header', {
        count: count == null ? '…' : formatCount(count, locale),
      })
  return (
    <button
      data-message-header
      data-unread={unread || undefined}
      type="button"
      aria-pressed={!!mode}
      title={label}
      aria-label={label}
      onClick={() => {
        if (summary.isError) void summary.refetch()
        change(mode ? undefined : 'unread')
      }}
      className={
        'ak-focus rounded-ak-control inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 border px-3 text-sm leading-none font-medium whitespace-nowrap focus-visible:outline-2 aria-pressed:ring-1 aria-pressed:ring-current ' +
        (unread
          ? 'bg-unread-soft text-unread border-unread-line hover:bg-unread-line/40 '
          : 'border-control-border bg-surface-raised text-ink hover:bg-neutral-soft ') +
        (appearance ?? '')
      }
    >
      <MessageCircle aria-hidden className="size-4 shrink-0" />
      <span className={labelClassName}>{t('customerMessages.messages')}</span>
      <span aria-live="polite" className="contents">
        {summary.isError ? (
          <span className="bg-ak-warning-soft text-ak-warning inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold">
            !
          </span>
        ) : unread ? (
          <span className="bg-unread text-surface-raised inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums">
            {formatCount(count, locale)}
          </span>
        ) : null}
      </span>
    </button>
  )
}

export function MessageFilterBar({
  filter: { mode, change },
}: {
  filter: Filter
}) {
  const t = useTranslations('dashboard.customerMessages')
  return (
    <div className="text-ink flex flex-wrap items-center gap-3 text-sm">
      <button
        type="button"
        className="ak-focus text-ink inline-flex min-h-9 items-center gap-2 rounded-lg bg-current/5 px-2 font-medium"
        onClick={() => change()}
        aria-label={t('clear')}
      >
        {t(mode === 'unread' ? 'unread' : 'messages')}
        <X aria-hidden size={15} />
      </button>
      <span className="opacity-75">{t('dates')}</span>
      <label className="flex min-h-9 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={mode === 'any'}
          onChange={(e) => change(e.target.checked ? 'any' : 'unread')}
        />
        {t('include')}
      </label>
    </div>
  )
}
