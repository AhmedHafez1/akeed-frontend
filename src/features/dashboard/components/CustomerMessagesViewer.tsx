'use client'

import { AWAITING_POLL_INTERVAL_MS } from '../domain/confirmationsPolling'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { createTranslator, useTranslations } from 'next-intl'
import drafts from '../lib/customerMessageDrafts.json'
import { Check, CheckCheck, ExternalLink, X } from 'lucide-react'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'
import { getFormatLocale } from '@/shared/lib/locale'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
  DialogClose,
} from '@/shared/ui/dialog'
import { akButton } from '@/shared/ui/ak-styles'
import {
  formatClockTime,
  formatOrderNumber,
  whatsAppChatUrl,
} from '../lib/orderDisplay'
import { formatOrderTitle } from '../domain/verificationRow'
import type { VerificationItem } from '../model/dashboard.model'
import {
  useCustomerReply,
  type PendingReply,
  type ReplyCost,
} from '../domain/useCustomerReply'
import { CustomerReplyComposer } from './CustomerReplyComposer'

type ReplyStatus =
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'unknown'
type Message = {
  id: string
  /** `out` is a reply sent from Akeed; older responses carry no direction. */
  direction?: 'in' | 'out'
  body: string
  received_at: string
  merchant_read_at: string | null
  status?: ReplyStatus | null
}
type History = {
  data: Message[]
  unread_count: number
  next_cursor: string | null
  reply: {
    phone: string
    language: string | null
    shared: boolean
    window_open?: boolean
    window_closes_at?: string | null
    can_send?: boolean
    cost?: ReplyCost | null
  } | null
}

const isUnread = (item: Message) =>
  item.direction !== 'out' && !item.merchant_read_at

// Only the dispatched template language determines the customer's greeting.
export function replyLink(row: VerificationItem, reply: History['reply']) {
  if (
    !reply ||
    !/^\+[1-9]\d{7,14}$/.test(reply.phone) ||
    row.customer_phone?.replace(/\D/g, '') !== reply.phone.slice(1)
  )
    return null
  const language = reply.language?.split(/[-_]/)[0] ?? ''
  const order = formatOrderNumber(row.order_number)
  if (!Object.hasOwn(drafts, language) || !order)
    return whatsAppChatUrl(reply.phone)
  const translate = createTranslator({
    locale: language,
    messages: drafts[language as keyof typeof drafts],
  })
  return whatsAppChatUrl(reply.phone, translate('draft', { order }))
}

// A rendered page can extend well beyond the viewport. Count only readable
// intersections, including messages that are taller than the entire panel.
export function collectDisplayed(root: HTMLElement, seen: Set<string>) {
  if (document.visibilityState !== 'visible') return
  const bounds = root.getBoundingClientRect()
  if (!bounds.height || !bounds.width) return
  for (const el of root.querySelectorAll<HTMLElement>('[data-unread-id]')) {
    const box = el.getBoundingClientRect()
    const visible =
      Math.min(bounds.bottom, box.bottom) - Math.max(bounds.top, box.top)
    if (box.height > 0 && visible >= Math.min(bounds.height, box.height) / 2)
      seen.add(el.dataset.unreadId!)
  }
}

// Read state is fixed at first display, even if a colleague reads the same message.
function MessageBubble({
  item,
  timeZone,
}: {
  item: Message
  timeZone: string
}) {
  const { locale } = useLocaleInfo()
  const m = useTranslations('dashboard.customerMessages')
  const [isUnread] = useState(!item.merchant_read_at)
  return (
    <article
      data-unread-id={isUnread ? item.id : undefined}
      className={
        'relative me-auto w-fit max-w-[85%] min-w-24 rounded-2xl rounded-ss-md border px-3.5 py-2.5 ' +
        (isUnread
          ? 'bg-unread-soft border-unread-line border-s-unread border-s-2'
          : 'border-current/10 bg-current/5')
      }
    >
      <p
        dir="auto"
        className="leading-relaxed wrap-anywhere whitespace-pre-wrap"
      >
        {item.body}
      </p>
      <span className="mt-1 flex items-center justify-end gap-1.5 text-xs opacity-75">
        {isUnread && (
          <span className="bg-unread size-1.5 shrink-0 rounded-full">
            <span className="sr-only">{m('unread')}</span>
          </span>
        )}
        <time dateTime={item.received_at}>
          {formatClockTime(item.received_at, locale, timeZone)}
        </time>
      </span>
    </article>
  )
}

function ReplyBubble({
  body,
  status,
  sentAt,
  timeZone,
  onRetry,
}: {
  body: string
  status: ReplyStatus
  sentAt?: string
  timeZone: string
  onRetry?: () => void
}) {
  const { locale } = useLocaleInfo()
  const m = useTranslations('dashboard.customerMessages')
  const failed = status === 'failed'
  return (
    <article
      data-reply-status={status}
      className={
        'relative ms-auto w-fit max-w-[85%] min-w-24 rounded-2xl rounded-se-md border px-3.5 py-2.5 ' +
        (failed
          ? 'bg-destructive-subtle border-destructive-border'
          : 'bg-primary-subtle border-primary-border') +
        (status === 'sending' ? ' opacity-70' : '')
      }
    >
      <p
        dir="auto"
        className="leading-relaxed wrap-anywhere whitespace-pre-wrap"
      >
        {body}
      </p>
      <span
        className={
          'mt-1 flex items-center justify-end gap-1.5 text-xs ' +
          (failed ? 'text-destructive-subtle-foreground' : 'opacity-75')
        }
      >
        {(status === 'delivered' || status === 'read') && (
          <CheckCheck
            aria-hidden
            size={14}
            className={status === 'read' ? 'text-info' : undefined}
          />
        )}
        {status === 'sent' && <Check aria-hidden size={14} />}
        <span>{m(`replyStatus.${status}`)}</span>
        {failed && onRetry && (
          <>
            <span aria-hidden>·</span>
            <button
              type="button"
              onClick={onRetry}
              className="ak-focus font-semibold underline"
            >
              {m('tryAgain')}
            </button>
          </>
        )}
        {sentAt && status !== 'sending' && !failed && (
          <time dateTime={sentAt}>
            {formatClockTime(sentAt, locale, timeZone)}
          </time>
        )}
      </span>
    </article>
  )
}

export function CustomerMessagesViewer({
  row,
  timeZone,
  onClose,
  appearance,
  statusBadge,
}: {
  row: VerificationItem
  timeZone: string
  onClose: (ids: string[]) => void
  appearance?: string
  /** The order's status, drawn by the skin in its own badge style. */
  statusBadge?: ReactNode
}) {
  const { locale, isRTL } = useLocaleInfo()
  const t = useTranslations('dashboard')
  const m = useTranslations('dashboard.customerMessages')
  const scroll = useRef<HTMLDivElement>(null)
  const seen = useRef(new Set<string>())
  const positioned = useRef(false)
  const beforeLoad = useRef<{ height: number; top: number } | null>(null)
  const query = useInfiniteQuery({
    queryKey: queryKeys.verifications.messageHistory(row.id),
    queryFn: ({ pageParam, signal }) =>
      api.get<History>(
        '/api/verifications/' +
          row.id +
          '/customer-messages' +
          (pageParam ? '?cursor=' + encodeURIComponent(pageParam) : ''),
        { signal, cache: 'no-store' }
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next_cursor,
    gcTime: 0,
    staleTime: 0,
    retry: (failures, error) =>
      failures < 1 && (!('status' in error) || Number(error.status) >= 500),
    refetchInterval: AWAITING_POLL_INTERVAL_MS,
    refetchOnWindowFocus: 'always',
  })
  // Never continue showing cached bodies after access is revoked.
  const denied =
    query.error &&
    'status' in query.error &&
    [401, 403, 404].includes(Number(query.error.status))
  const pages = denied ? undefined : query.data?.pages
  const first = pages?.[0]
  const items = useMemo(
    () =>
      Array.from(
        new Map(
          (pages ?? []).flatMap((page) =>
            page.data.map((item) => [item.id, item] as const)
          )
        ).values()
      ).reverse(),
    [pages]
  )
  const needsOlder =
    !!first &&
    query.hasNextPage &&
    items.filter(isUnread).length < first.unread_count
  const reply = first?.reply
  const composer = useCustomerReply(row.id, reply?.cost ?? null)
  const pendingCount = composer.pending.length
  const { fetchNextPage, isFetching, isError } = query
  useEffect(() => {
    if (needsOlder && !isFetching && !isError) void fetchNextPage()
  }, [needsOlder, fetchNextPage, isFetching, isError, items])
  useLayoutEffect(() => {
    const root = scroll.current
    if (!root || !items.length || isError) return
    if (!positioned.current) {
      if (needsOlder) return
      const anchor =
        root.querySelector<HTMLElement>('[data-unread-divider]') ??
        root.querySelector<HTMLElement>('[data-unread-id]')
      root.scrollTop = anchor
        ? Math.max(0, anchor.offsetTop - 12)
        : root.scrollHeight
      positioned.current = true
    } else if (beforeLoad.current && !isFetching) {
      root.scrollTop =
        beforeLoad.current.top + root.scrollHeight - beforeLoad.current.height
      beforeLoad.current = null
    }
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => collectDisplayed(root, seen.current))
    }
    schedule()
    root.addEventListener('scroll', schedule)
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [items, isError, isFetching, needsOlder])
  const sentCount = useRef(pendingCount)
  useEffect(() => {
    const root = scroll.current
    if (root && pendingCount > sentCount.current)
      root.scrollTop = root.scrollHeight
    sentCount.current = pendingCount
  }, [pendingCount])
  const link =
    first && items.length && !isError && !needsOlder
      ? replyLink(row, first.reply)
      : null
  const date = new Intl.DateTimeFormat(getFormatLocale(locale), {
    timeZone,
    dateStyle: 'medium',
  })
  const label = formatOrderTitle(row, t('table.orderFallbackPrefix'))
  const firstUnreadId = items.find(isUnread)?.id
  const canReply = !!reply?.can_send && !isError && !needsOlder
  // Inside the 24 hours, but the number the customer wrote to cannot send.
  const senderDown =
    !!reply?.window_open && !reply.can_send && reply.cost === null && !!link
  const loadOlder = () => {
    const root = scroll.current
    if (root && positioned.current)
      beforeLoad.current = { height: root.scrollHeight, top: root.scrollTop }
    void fetchNextPage()
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose(denied ? [] : [...seen.current])
      }}
    >
      <DialogContent
        hideClose
        dir={isRTL ? 'rtl' : 'ltr'}
        // A light dim with no blur keeps the orders table readable behind.
        overlayClassName="bg-black/15 backdrop-blur-none"
        className={
          '!fixed !inset-y-0 !flex !h-dvh !max-w-none !translate-x-0 !translate-y-0 flex-col !gap-0 !overflow-hidden !rounded-none !border-0 !p-0 md:!w-[420px] ' +
          (isRTL ? '!right-auto !left-0 ' : '!right-0 !left-auto ') +
          (appearance ?? '')
        }
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          requestAnimationFrame(() => {
            const matches = Array.from(
              document.querySelectorAll<HTMLElement>('[data-message-entry]')
            ).filter(
              (el) =>
                el.dataset.messageEntry === row.id &&
                el.getClientRects().length > 0
            )
            const target =
              matches.find((el) => el.closest('[role="dialog"]')) ??
              matches[0] ??
              document.querySelector<HTMLElement>('[data-message-header]')
            target?.focus({ preventScroll: true })
          })
        }}
      >
        <header className="border-b border-current/10 px-5 pt-3 pb-4">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="min-w-0 !text-base leading-snug !font-semibold wrap-anywhere">
              <span className="sr-only">{m('title')} · </span>
              <bdi>{row.customer_name || t('table.unknownCustomer')}</bdi>
            </DialogTitle>
            <DialogClose
              aria-label={t('confirmations.actions.close')}
              className="ak-focus -me-2 flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-current/5"
            >
              <X size={18} />
            </DialogClose>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <DialogDescription className="flex min-w-0 flex-wrap items-center gap-x-2 !text-sm text-current">
              <bdi dir="ltr" className="opacity-75">
                {row.customer_phone || t('table.noPhone')}
              </bdi>
              <span aria-hidden className="opacity-40">
                ·
              </span>
              <bdi className="font-medium wrap-anywhere">{label}</bdi>
            </DialogDescription>
            {statusBadge && <div className="shrink-0">{statusBadge}</div>}
          </div>
        </header>
        <div
          ref={scroll}
          tabIndex={0}
          role="region"
          aria-label={m('title')}
          className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-4 text-sm [overflow-anchor:none] focus-visible:outline-offset-[-3px]"
        >
          {isError ? (
            <div role="alert">
              {m('error')}{' '}
              <button
                type="button"
                className="ak-focus min-h-10 underline"
                onClick={() =>
                  query.isFetchNextPageError
                    ? loadOlder()
                    : void query.refetch()
                }
              >
                {t('confirmations.error.retry')}
              </button>
            </div>
          ) : query.isPending || needsOlder ? (
            <p role="status">{m('loading')}</p>
          ) : !items.length ? (
            <p role="status">{m('empty')}</p>
          ) : (
            query.hasNextPage && (
              <button
                type="button"
                className="ak-focus mx-auto block min-h-9 underline"
                disabled={isFetching}
                onClick={loadOlder}
              >
                {m('older')}
              </button>
            )
          )}
          {items.map((item, i) => {
            const day = date.format(new Date(item.received_at))

            return (
              <div key={item.id} className="flex flex-col gap-2">
                {(!i ||
                  date.format(new Date(items[i - 1].received_at)) !== day) && (
                  <div className="my-2 self-center rounded-full bg-current/5 px-3 py-0.5 text-xs opacity-80">
                    {day}
                  </div>
                )}
                {item.id === firstUnreadId && (
                  <div
                    data-unread-divider
                    className="text-unread my-1 flex items-center gap-2 text-xs font-medium"
                  >
                    <span aria-hidden className="bg-unread-line h-px flex-1" />
                    {m('newDivider')}
                    <span aria-hidden className="bg-unread-line h-px flex-1" />
                  </div>
                )}
                {item.direction === 'out' ? (
                  <ReplyBubble
                    body={item.body}
                    status={item.status ?? 'sent'}
                    sentAt={item.received_at}
                    timeZone={timeZone}
                    onRetry={
                      canReply && !composer.text
                        ? () => composer.setText(item.body)
                        : undefined
                    }
                  />
                ) : (
                  <MessageBubble item={item} timeZone={timeZone} />
                )}
              </div>
            )
          })}
          {composer.pending.map((item: PendingReply) => (
            <ReplyBubble
              key={item.key}
              body={item.body}
              status={item.status}
              timeZone={timeZone}
              onRetry={() => composer.retry(item.key)}
            />
          ))}
        </div>
        {items.length > 0 && !needsOlder && canReply && reply && (
          <footer className="border-t border-current/10 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <CustomerReplyComposer
              shared={reply.shared}
              cost={reply.cost ?? null}
              text={composer.text}
              onText={composer.setText}
              onSend={composer.send}
              busy={composer.busy}
              alert={composer.alert}
            />
            {link && (
              <a
                className={
                  akButton({ variant: 'tinted', size: 'row' }) +
                  ' mt-2.5 w-full'
                }
                href={link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {m('reply')}
                <ExternalLink aria-hidden size={15} />
              </a>
            )}
          </footer>
        )}
        {items.length > 0 && !needsOlder && !canReply && (
          <footer className="space-y-2 border-t border-current/10 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {link ? (
              <a
                className={
                  akButton({ variant: 'primary', size: 'md' }) + ' w-full'
                }
                href={link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {m('reply')}
                <ExternalLink aria-hidden size={15} />
              </a>
            ) : (
              <button
                disabled
                className={
                  akButton({ variant: 'primary', size: 'md' }) + ' w-full'
                }
              >
                {m('reply')}
              </button>
            )}
            {senderDown && (
              <p
                role="alert"
                className="bg-destructive-subtle text-destructive-subtle-foreground rounded-lg px-2.5 py-2 text-xs"
              >
                {m('composer.alert.sender')}
              </p>
            )}
            <p className="text-center text-xs leading-relaxed opacity-80">
              {!link
                ? isError
                  ? m('error')
                  : m('unavailable')
                : reply?.window_open === false
                  ? m('windowClosed')
                  : m('external')}
            </p>
          </footer>
        )}
      </DialogContent>
    </Dialog>
  )
}
