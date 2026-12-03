import type { VerificationItem } from '../model/dashboard.model'
import { orderTotalDecimalPlaces } from '@/shared/commerce/orderCommerce'
import { getFormatLocale, type SupportedLocale } from '@/shared/lib/locale'
import { formatOrderAmount } from '../lib/orderDisplay'
import { EXPLAINED_LIFECYCLE_REASONS } from './verificationLifecycle'

/**
 * Every value a verification row displays, derived once.
 *
 * Both tables render the same nine columns from these helpers, so a row shows
 * the same order title, the same total, the same dates and the same explanation
 * whichever runtime mode a merchant is looking at. Formatting is pinned to the
 * organization's reporting timezone rather than the browser's, which is what
 * previously let one mode date a row a day apart from the other.
 */

export function formatOrderTitle(
  verification: VerificationItem,
  fallbackLabel: string
): string {
  if (verification.order_number) {
    return `#${verification.order_number}`
  }
  return `${fallbackLabel} ${verification.order_id.slice(0, 8)}`
}

export function formatCurrencyTotal(
  verification: VerificationItem,
  locale: string
): string {
  if (!verification.total_price) return '-'

  const currency = verification.currency ?? 'SAR'
  const places = orderTotalDecimalPlaces(currency)
  try {
    return new Intl.NumberFormat(getFormatLocale(locale), {
      style: 'currency',
      currency,
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    }).format(Number(verification.total_price))
  } catch {
    return `${verification.total_price} ${currency}`
  }
}

/**
 * The details view's total, written like the order list's (`749.95 EGP`; in
 * Arabic `ج.م 749.95` left to right). Render inside `<bdi dir="ltr">`.
 */
export function formatOrderTotal(
  verification: VerificationItem,
  locale: SupportedLocale
): string {
  if (!verification.total_price) return '-'
  if (!Number.isFinite(Number(verification.total_price))) return '-'
  return formatOrderAmount(
    verification.total_price,
    verification.currency ?? 'SAR',
    locale
  )
}

export function formatCreatedDate(
  value: string | null,
  locale: string,
  timeZone: string
): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat(getFormatLocale(locale), {
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(date)
}

export function formatCreatedTime(
  value: string | null,
  locale: string,
  timeZone: string
): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(getFormatLocale(locale), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date)
}

export function formatTooltipDateTime(
  value: string | null,
  locale: string,
  timeZone: string
): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(getFormatLocale(locale), {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date)
}

/** The timestamp that explains when the row reached its current status. */
export function getStatusTimestamp(
  verification: VerificationItem
): string | null {
  switch (verification.status) {
    case 'sent':
      return verification.last_sent_at
    case 'delivered':
      return verification.delivered_at
    case 'read':
      return verification.read_at
    case 'confirmed':
      return verification.confirmed_at
    case 'canceled':
      return verification.canceled_at
    case 'expired':
      return verification.expired_at
    case 'no_reply':
      return verification.no_reply_at
    case 'no_whatsapp':
      return verification.no_whatsapp_at ?? null
    default:
      return null
  }
}

/**
 * When anything last happened on the row: the newest of the server's
 * `updated_at`, every lifecycle timestamp, the customer's shipping reply, its
 * "Mark done" and an open change request, or the order time when nothing
 * has happened yet. Taking the newest keeps the column right for a step that
 * was recorded without touching `updated_at`. The shipping record's own
 * `updated_at` stays out: opening the tracking link moves it too.
 */
export function getLastUpdateAt(verification: VerificationItem): string | null {
  const candidates = [
    verification.created_at,
    verification.updated_at,
    verification.last_sent_at,
    verification.delivered_at,
    verification.read_at,
    verification.confirmed_at,
    verification.canceled_at,
    verification.expired_at,
    verification.no_reply_at,
    verification.follow_up_sent_at,
    verification.shipping?.customer_replied_at,
    verification.shipping?.resolved_at,
    verification.change_request?.opened_at,
  ]
  let latest: string | null = null
  let latestTime = Number.NEGATIVE_INFINITY
  for (const value of candidates) {
    if (!value) continue
    const time = new Date(value).getTime()
    if (Number.isNaN(time) || time <= latestTime) continue
    latest = value
    latestTime = time
  }
  return latest
}

/**
 * The i18n key for the row's explanatory sub-line.
 *
 * A recorded reason wins over the generic status description, because it says
 * something the status alone cannot — which plan limit was hit, which source
 * went inactive. An unrecognized reason code falls back to a generic sentence
 * rather than rendering a raw identifier at the merchant.
 */
export function resolveRowDescriptionKey(
  verification: VerificationItem
): string {
  // Says what to do next: call the customer.
  if (verification.status === 'no_whatsapp') return 'descriptions.no_whatsapp'
  // Says it will send itself; the stored reason would say to retry.
  if (verification.status === 'blocked') return 'descriptions.blocked'
  const reason = verification.reason
  if (reason) {
    return EXPLAINED_LIFECYCLE_REASONS.has(reason)
      ? `reasons.${reason}`
      : 'reasons.generic'
  }
  return `descriptions.${verification.status}`
}
