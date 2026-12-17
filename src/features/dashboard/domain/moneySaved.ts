import type { MoneySaved } from '../model/dashboard.model'

/** The largest cost the server accepts, in the store's currency. */
export const MAX_REFUSED_ORDER_COST = 1_000_000

const EASTERN_DIGITS = /[٠-٩۰-۹]/g

/**
 * A typed cost as a number, or null when it is not a usable amount: above 0,
 * at most 1,000,000, at most three decimals. Arabic and Persian digits and a
 * decimal comma are accepted.
 */
export function parseRefusedOrderCost(text: string): number | null {
  const latin = text
    .trim()
    .replace(EASTERN_DIGITS, (digit) =>
      String((digit.charCodeAt(0) & 0xf) % 10)
    )
    .replace(/[٫,]/g, '.')
  if (!/^\d+(\.\d{1,3})?$/.test(latin)) return null
  const value = Number(latin)
  return value > 0 && value <= MAX_REFUSED_ORDER_COST ? value : null
}

/**
 * What the money saved card shows: an amount, or the count with a request
 * for the cost when there is no cost yet.
 */
export type MoneySavedView =
  | {
      kind: 'amount'
      amount: number
      currency: string
      orders: number
      perOrder: number
      estimate: boolean
    }
  | { kind: 'askCost'; orders: number; currency: string | null }

export function moneySavedView(savings: MoneySaved): MoneySavedView {
  const { cost } = savings
  if (!cost || savings.amount === null)
    return {
      kind: 'askCost',
      orders: savings.orders,
      currency: savings.currency,
    }
  return {
    kind: 'amount',
    amount: savings.amount,
    currency: cost.currency,
    orders: savings.orders,
    perOrder: cost.amount,
    estimate: cost.source === 'default',
  }
}
