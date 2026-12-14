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
      <span className="block min-w-10 text-center opacity-50">—</span>
    )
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
        'ak-focus inline-flex shrink-0 items-center justify-center gap-1 rounded-lg text-sm font-semibold tabular-nums hover:bg-current/5 focus-visible:outline-2 ' +
        (mobile ? 'size-auto min-h-11 min-w-11 ' : 'min-h-8 min-w-10 ') +
        (counts.unread_count ? 'text-success' : 'text-ink-muted')
      }
      onClick={(e) => {
        e.stopPropagation()
        onOpen(row)
      }}
    >
      <MessageCircle className="size-4" aria-hidden />
      {count}
    </button>
  )
}

export function MessageHeader({
  filter: { mode, change, summary },
}: {
  filter: Filter
}) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const count = summary.data?.unread_count
  const label = summary.isError
    ? t('customerMessages.error')
    : t('customerMessages.header', {
        count: count == null ? '…' : formatCount(count, locale),
      })
  return (
    <button
      data-message-header
      type="button"
      aria-pressed={!!mode}
      title={label}
      aria-label={label}
      onClick={() => {
        if (summary.isError) void summary.refetch()
        change(mode ? undefined : 'unread')
      }}
      className="ak-focus text-ink dark:!text-ink inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-current/20 px-3 text-sm font-medium hover:bg-current/5 focus-visible:outline-2 aria-pressed:bg-current/10"
    >
      <MessageCircle aria-hidden className="size-4" />
      {t('customerMessages.messages')}
      <span
        aria-live="polite"
        className={count ? 'text-success font-semibold' : ''}
      >
        {summary.isError
          ? '!'
          : count == null
            ? '…'
            : formatCount(count, locale)}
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
