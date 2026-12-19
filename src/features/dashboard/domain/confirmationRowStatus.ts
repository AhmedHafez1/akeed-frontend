import { depositStatusKind, type DepositStatusKind } from '@/features/deposits'
import { formatOrderNumber } from '../lib/orderDisplay'
import type { VerificationItem } from '../model/dashboard.model'
import { deliveryFailureKey } from './deliveryFailure'
import { isShippingReason, isShippingSent } from './shippingStatus'

export type RowStatusTone = 'success' | 'critical' | 'warning' | 'neutral'

/**
 * Which of the standalone badge styles a status wears. Finer than the tone:
 * "awaiting reply" (info) and "scheduled" (neutral) share a tone but not a
 * look, and "canceled" and "failed" share one but not an icon.
 */
export type RowStatusKind =
  | 'pending'
  | 'needsAction'
  | 'confirmed'
  | 'canceled'
  | 'failed'
  | 'scheduled'
  | 'noWhatsApp'

/**
 * What the status column shows for a row: one badge and an optional sub-line.
 *
 * Keys are relative to `dashboard.confirmations.status`; the sub-line may
 * carry a `time` parameter the view formats. Whether a row needs the merchant
 * is the server's `action_reason` — this only chooses the words for it.
 */
export interface RowStatusView {
  badge: string
  tone: RowStatusTone
  kind: RowStatusKind
  sub?: string
  /** An ISO time the sub-line interpolates as `{time}`. */
  subTime?: string
  /**
   * The Polaris tone when it differs from the kind's: a deposit to review
   * or a COD amount to confirm wears "attention", waiting wears "info".
   */
  embeddedTone?: 'info' | 'attention' | 'warning' | 'critical'
}

const DEPOSIT_STATUS: Record<
  DepositStatusKind,
  Pick<RowStatusView, 'tone' | 'kind' | 'embeddedTone'>
> = {
  awaiting: { tone: 'neutral', kind: 'pending', embeddedTone: 'info' },
  review: { tone: 'warning', kind: 'needsAction', embeddedTone: 'attention' },
  handoff: { tone: 'warning', kind: 'needsAction', embeddedTone: 'attention' },
  received: { tone: 'success', kind: 'confirmed' },
  reconciliation: {
    tone: 'warning',
    kind: 'needsAction',
    embeddedTone: 'warning',
  },
  overdue: { tone: 'warning', kind: 'needsAction', embeddedTone: 'warning' },
  failed: { tone: 'critical', kind: 'failed', embeddedTone: 'critical' },
  sync: { tone: 'critical', kind: 'failed', embeddedTone: 'critical' },
  syncing: { tone: 'neutral', kind: 'pending', embeddedTone: 'info' },
  refund: { tone: 'warning', kind: 'needsAction', embeddedTone: 'warning' },
}

function isAfter(later: string | null, earlier: string | null): boolean {
  if (!later || !earlier) return false
  return new Date(later).getTime() > new Date(earlier).getTime()
}

export function resolveRowStatus(
  row: VerificationItem,
  options: { showStoreCancellation?: boolean } = {}
): RowStatusView {
  // An open change request outranks the awaiting status it sits on: the
  // order must not ship until it is settled.
  if (row.change_request) {
    return { badge: 'changeRequested', tone: 'warning', kind: 'needsAction' }
  }
  // A deposit's state replaces the status: one line, no new column.
  const deposit = depositStatusKind(row)
  if (deposit)
    return { badge: `deposit.${deposit}`, ...DEPOSIT_STATUS[deposit] }
  // A shipping reply or an unreached customer is the Shipping cell's to say:
  // the status keeps the confirmation result (the row stays amber).
  switch (row.status) {
    case 'confirmed':
      return {
        badge: 'confirmed',
        tone: 'success',
        kind: 'confirmed',
        sub:
          row.confirmation_source === 'merchant_manual'
            ? 'sub.manual'
            : isAfter(row.confirmed_at, row.follow_up_sent_at)
              ? 'sub.afterFollowUp'
              : undefined,
      }
    case 'canceled':
      // A confirm after Akeed canceled it on its own needs the merchant, so
      // it wears amber instead of the red "Canceled".
      if (row.action_reason === 'late_reply_after_auto_cancel') {
        return {
          badge: 'confirmedAfterCancel',
          tone: 'warning',
          kind: 'needsAction',
          sub: 'sub.lateReplyAfterAutoCancel',
        }
      }
      // The badge is just "Canceled"; who canceled it is the sub-line.
      return {
        badge: 'canceled',
        tone: 'critical',
        kind: 'canceled',
        sub:
          row.cancellation_source === 'automatic_no_reply'
            ? 'sub.canceledAutomatically'
            : options.showStoreCancellation && row.canceled_in_store
              ? 'sub.canceledInStore'
              : row.cancellation_source === 'merchant_no_reply'
                ? 'sub.canceledNoReply'
                : row.cancellation_source === 'merchant_no_whatsapp'
                  ? 'sub.canceledNoWhatsApp'
                  : row.cancellation_source === 'merchant_duplicate'
                    ? 'sub.canceledDuplicate'
                    : row.cancellation_source === 'merchant_risky_customer'
                      ? 'sub.canceledRiskyCustomer'
                      : 'sub.canceledByCustomer',
      }
    case 'failed':
      return {
        badge: 'failed',
        tone: 'critical',
        kind: 'failed',
        sub:
          row.reason === 'provider_delivery_failed'
            ? `failure.${deliveryFailureKey(row.failure_code)}`
            : 'failure.notSent',
      }
    case 'no_whatsapp':
      // The customer number cannot receive WhatsApp: the merchant calls.
      return {
        badge: 'noWhatsApp',
        tone: 'warning',
        kind: 'noWhatsApp',
        sub: 'sub.callCustomer',
      }
    case 'on_hold':
      // Held because the customer is Risky, or because it has the same phone
      // and total as an earlier order: nothing sent until the merchant decides.
      if (row.action_reason === 'risky_customer') {
        return {
          badge: 'riskyCustomer',
          tone: 'warning',
          kind: 'needsAction',
          sub: 'sub.riskyCustomer',
        }
      }
      return {
        badge: 'possibleDuplicate',
        tone: 'warning',
        kind: 'needsAction',
        sub: 'sub.possibleDuplicate',
      }
    case 'blocked':
      // Out of allowance or credits; Akeed sends it once capacity returns.
      return {
        badge: 'blocked',
        tone: 'warning',
        kind: 'needsAction',
        sub: 'sub.waitingForCapacity',
      }
    case 'queued':
    case 'sending':
    case 'pending':
      return row.scheduled_for
        ? {
            badge: 'scheduled',
            tone: 'neutral',
            kind: 'scheduled',
            sub: 'sub.sendsAt',
            subTime: row.scheduled_for,
          }
        : { badge: 'pending', tone: 'neutral', kind: 'pending' }
    case 'awaiting_start':
      return { badge: 'awaitingStart', tone: 'neutral', kind: 'scheduled' }
    case 'not_started':
      return { badge: 'notStarted', tone: 'neutral', kind: 'scheduled' }
    default:
      break
  }

  if (
    (row.action_reason && !isShippingReason(row.action_reason)) ||
    row.status === 'no_reply'
  ) {
    return {
      badge: 'noReply',
      tone: 'warning',
      kind: 'needsAction',
    }
  }
  return { badge: 'awaitingReply', tone: 'neutral', kind: 'pending' }
}

/** A row the merchant should act on gets the amber highlight. */
export function isNeedsActionRow(row: VerificationItem): boolean {
  return Boolean(row.action_reason)
}

/**
 * A real confirmed order the merchant can follow up with shipping details,
 * unless the Shipped message already went out automatically. The phone check
 * stays with the link builder, which returns null without one.
 */
export function canSendShippingInfo(row: VerificationItem): boolean {
  return (
    row.status === 'confirmed' && !row.is_test && !isShippingSent(row.shipping)
  )
}

/** The earlier order a held row may duplicate ("#1041"), or null. */
export function duplicateOrderLabel(row: VerificationItem): string | null {
  return formatOrderNumber(row.duplicate_of?.order_number ?? null)
}
