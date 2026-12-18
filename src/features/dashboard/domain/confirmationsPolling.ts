import { isDepositSyncPending } from '@/features/deposits'
import type {
  CapacitySummary,
  VerificationItem,
} from '../model/dashboard.model'
import { isShippingSent } from './shippingStatus'
import { isAwaitingOutcome } from './verificationLifecycle'

/** While a customer may still answer the confirmation. */
export const AWAITING_POLL_INTERVAL_MS = 180_000
/** While a recent Shipped message may still get a reply. */
export const SHIPPING_REPLY_POLL_INTERVAL_MS = AWAITING_POLL_INTERVAL_MS
/** How long after a Shipped message a reply is still watched for. */
export const SHIPPING_REPLY_WINDOW_MS = 24 * 60 * 60 * 1000
const HELD_ORDERS_POLL_INTERVAL_MS = 5_000
export const DEPOSIT_SYNC_POLL_INTERVAL_MS = 5_000

export function heldOrdersPollInterval(capacity?: CapacitySummary | null) {
  return capacity?.held_orders_state === 'sending' && capacity.blocked_count > 0
    ? HELD_ORDERS_POLL_INTERVAL_MS
    : false
}

/** A Shipped message that went out recently and has no reply yet. */
function awaitsShippingReply(row: VerificationItem, now: number): boolean {
  const shipping = row.shipping
  if (!isShippingSent(shipping) || !shipping || shipping.customer_reply)
    return false
  const updatedAt = new Date(shipping.updated_at).getTime()
  return (
    Number.isFinite(updatedAt) && now - updatedAt < SHIPPING_REPLY_WINDOW_MS
  )
}

export function pendingDepositIds(rows: VerificationItem[]) {
  return rows
    .filter((row) => isDepositSyncPending(row.deposit))
    .slice(0, 30)
    .map((row) => row.id)
}

/** Ordinary polling remains independent of five-second progress checks. */
export function routinePollInterval(
  rows: VerificationItem[],
  now: number
): number | false {
  if (
    rows.some(
      (row) =>
        isAwaitingOutcome(row.status) ||
        row.customer_cancellation?.status === 'pending'
    )
  )
    return AWAITING_POLL_INTERVAL_MS
  if (rows.some((row) => awaitsShippingReply(row, now)))
    return SHIPPING_REPLY_POLL_INTERVAL_MS
  return false
}
