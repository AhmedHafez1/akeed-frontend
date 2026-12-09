import type { ShopifyPlanId } from './shopifyPlans'

/** USD micro-dollars per dollar: rates and caps arrive as whole integers. */
export const MICROS_PER_USD = 1_000_000
const MICROS_PER_CENT = 10_000

/** A Shopify store's extra messages, as `GET /api/onboarding/extra-messages` returns them. */
export interface ExtraMessagesView {
  /** The rollout includes this store and its plan has a per-message rate. */
  offered: boolean
  planId: ShopifyPlanId | null
  rateMicros: number | null
  capLimits: {
    minMicros: number
    defaultMicros: number
    maxMicros: number
  } | null
  enabled: boolean
  capMicros: number | null
  consentedRateMicros: number | null
  /** On, but the plan's rate rose above the agreed one: paused until accepted. */
  needsConsent: boolean
  /** Shopify shows the extra-message meter on the subscription. */
  metered: boolean
  inTrial: boolean
  trialEndsAt: string | null
  /** Orders held for want of capacity; they send once extra messages can. */
  heldOrders: number
  period: {
    start: string
    end: string | null
    count: number
    micros: number
    allowanceUsed: number
    allowanceLimit: number
  } | null
  promptDismissedAt: string | null
}

export const EXTRA_MESSAGES_ERROR_CODES = {
  readOnly: 'SHOPIFY_EXTRA_MESSAGES_READ_ONLY',
  unavailable: 'SHOPIFY_EXTRA_MESSAGES_UNAVAILABLE',
  capInvalid: 'SHOPIFY_EXTRA_MESSAGES_CAP_INVALID',
} as const

/**
 * A USD amount for display: whole dollars bare ("$25"), cents to two places
 * ("$22.50") and per-message rates to three ("$0.025"). Always Latin digits
 * and a leading "$", rendered inside an LTR isolate by the caller.
 */
export function formatUsdMicros(micros: number): string {
  const digits =
    micros % MICROS_PER_USD === 0 ? 0 : micros % MICROS_PER_CENT === 0 ? 2 : 3
  return `$${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(micros / MICROS_PER_USD)}`
}

/** About how many extra messages a cap pays for at a rate. */
export function messagesForCap(capMicros: number, rateMicros: number): number {
  return rateMicros > 0 ? Math.floor(capMicros / rateMicros) : 0
}

export type CapInputProblem = 'missing' | 'belowMinimum' | 'aboveMax' | 'cents'

/**
 * Reads a typed dollar limit ("25", "12.50") as micro-dollars, or says what
 * is wrong with it against the plan's range. Whole cents only, as the server
 * requires.
 */
export function parseCapInput(
  text: string,
  limits: { minMicros: number; maxMicros: number }
): { capMicros: number } | { problem: CapInputProblem } {
  const value = text.trim().replace(/^\$/, '').trim()
  if (!/^\d+(\.\d+)?$/.test(value)) return { problem: 'missing' }
  const [whole, fraction = ''] = value.split('.')
  if (fraction.length > 2) return { problem: 'cents' }
  const capMicros =
    Number(whole) * MICROS_PER_USD +
    Number(fraction.padEnd(2, '0')) * MICROS_PER_CENT
  if (capMicros < limits.minMicros) return { problem: 'belowMinimum' }
  if (capMicros > limits.maxMicros) return { problem: 'aboveMax' }
  return { capMicros }
}

/** A cap as the text its field starts with: "25" or "12.50". */
export function capInputText(capMicros: number): string {
  return formatUsdMicros(capMicros).slice(1).replace(/,/g, '')
}

export type ExtraMessagesBannerKind =
  /** Most of the plan used and extra messages off: invite once per period. */
  | 'offer'
  /** Plan used up and extra messages off: confirmations are paused. */
  | 'off'
  /** On and close to the cap. */
  | 'near'
  /** On, and the next extra message would pass the cap. */
  | 'cap'
  /** On, but paused until the merchant accepts a raised rate. */
  | 'rate'
  /** On, plan used up, but Shopify has not listed the meter yet: orders wait. */
  | 'waiting'

/**
 * Switched on by the merchant but not yet usable: Shopify has not listed the
 * extra-message meter on the subscription, so the plan's limit still applies.
 */
export function isExtraMessagesWaiting(
  view: ExtraMessagesView | null | undefined
): boolean {
  return Boolean(
    view?.offered &&
    view.enabled &&
    !view.needsConsent &&
    !view.metered &&
    !view.inTrial
  )
}

/** Extra messages will carry on once the plan's messages run out. */
export function extraMessagesCarryOn(
  view: ExtraMessagesView | null | undefined
): boolean {
  return Boolean(
    view?.offered &&
    view.enabled &&
    !view.needsConsent &&
    view.metered &&
    !view.inTrial &&
    view.rateMicros !== null &&
    view.capMicros !== null
  )
}

/** The share of the plan after which the offer appears, as today's warning. */
const OFFER_FROM_PERCENT = 80
const NEAR_CAP_PERCENT = 90

/**
 * Which extra-message banner the dashboard shows, if any. Stores that cannot
 * bill extra messages yet (outside the rollout, in a trial) see none and keep
 * today's plan banners. A store that switched them on before Shopify listed
 * the meter is told its held orders are waiting for Shopify.
 */
export function extraMessagesBanner(
  view: ExtraMessagesView | null | undefined
): ExtraMessagesBannerKind | null {
  if (isExtraMessagesWaiting(view) && view?.period) {
    const { allowanceUsed, allowanceLimit } = view.period
    return allowanceLimit > 0 && allowanceUsed >= allowanceLimit
      ? 'waiting'
      : null
  }
  if (!view?.offered || !view.metered || view.inTrial || !view.period)
    return null
  if (view.rateMicros === null) return null
  const { allowanceUsed, allowanceLimit } = view.period
  const usedUp = allowanceLimit > 0 && allowanceUsed >= allowanceLimit
  if (view.enabled && view.needsConsent) return usedUp ? 'rate' : null
  if (!view.enabled) {
    if (usedUp) return 'off'
    const nearPlan =
      allowanceLimit > 0 &&
      allowanceUsed * 100 >= allowanceLimit * OFFER_FROM_PERCENT
    const dismissedThisPeriod =
      view.promptDismissedAt !== null &&
      view.promptDismissedAt.slice(0, 10) >= view.period.start
    return nearPlan && !dismissedThisPeriod ? 'offer' : null
  }
  if (view.capMicros === null || view.period.count === 0) return null
  if (view.period.micros + view.rateMicros > view.capMicros) return 'cap'
  if (view.period.micros * 100 >= view.capMicros * NEAR_CAP_PERCENT)
    return 'near'
  return null
}

/** The banners that mean confirmations are paused, in place of the plan's. */
export function isPausedBanner(kind: ExtraMessagesBannerKind | null) {
  return (
    kind === 'off' || kind === 'cap' || kind === 'rate' || kind === 'waiting'
  )
}
