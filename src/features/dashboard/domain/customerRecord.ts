import type { CustomerHistory } from '../model/dashboard.model'

/**
 * How a customer's other orders read at a glance.
 *
 * `risk` finished at least `RISK_MIN_FINISHED` orders and let down at least as
 * many as they confirmed; `trusted`
 * confirmed at least `TRUSTED_MIN_CONFIRMED` and is not a risk; `returning`
 * has other orders but no pattern yet; `new` has none. Only `risk` and
 * `trusted` are marked in a list.
 */
export type CustomerRecordKind = 'new' | 'risk' | 'trusted' | 'returning'

/** One unanswered or canceled order is too little to call a customer a risk. */
export const RISK_MIN_FINISHED = 2

/** One confirmed order is too little to call a customer trusted. */
export const TRUSTED_MIN_CONFIRMED = 2

export interface CustomerRecord {
  kind: CustomerRecordKind
  otherOrders: number
  confirmed: number
  canceled: number
  noReply: number
  /** Canceled plus never answered. */
  unconfirmed: number
  /** Other Akeed stores the counts include; 0 for this store only. */
  otherStores: number
}

export function resolveCustomerRecord(
  history: CustomerHistory | null | undefined
): CustomerRecord | null {
  if (!history) return null
  const unconfirmed = history.canceled + history.no_reply
  const kind: CustomerRecordKind =
    history.other_orders === 0
      ? 'new'
      : unconfirmed > 0 &&
          unconfirmed >= history.confirmed &&
          unconfirmed + history.confirmed >= RISK_MIN_FINISHED
        ? 'risk'
        : history.confirmed >= TRUSTED_MIN_CONFIRMED
          ? 'trusted'
          : 'returning'
  return {
    kind,
    otherOrders: history.other_orders,
    confirmed: history.confirmed,
    canceled: history.canceled,
    noReply: history.no_reply,
    unconfirmed,
    otherStores: history.other_stores ?? 0,
  }
}

/** Whether a list row carries the customer's badge. */
export function isMarkedInList(kind: CustomerRecordKind): boolean {
  return kind === 'risk' || kind === 'trusted'
}
