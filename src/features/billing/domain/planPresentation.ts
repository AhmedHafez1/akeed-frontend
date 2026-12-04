/**
 * How the embedded app presents a Shopify plan. Plans are sold in orders: each
 * card shows the plan's monthly figure and what it adds to the plan below it.
 * The Plan tab and the plan picker read this one model. Message keys live in
 * `billing.embeddedPlans`, except plan names (`embeddedOnboarding`).
 */
import type { ShopifyPlanId } from './shopifyPlans'

export const PLAN_NAME_KEYS: Record<ShopifyPlanId, string> = {
  starter: 'planStarterName',
  lite: 'planLiteName',
  basic: 'planBasicName',
  pro: 'planProName',
  business: 'planBusinessName',
}

/** `billing.embeddedPlans.planFeatures.*`. */
export type PlanOfferItem =
  | 'confirmation'
  | 'branding'
  | 'tags'
  | 'dashboard'
  | 'reminders'
  | 'thankYou'
  | 'deposits'
  | 'ownNumber'
  | 'shipping'
  | 'unlimited'
  | 'priority'

export interface PlanOffer {
  /** Lite sends one confirmation per order, so its figure is exact. */
  exact: boolean
  /** The plan whose features this one includes ("Everything in …, plus"). */
  includes: ShopifyPlanId | null
  items: readonly PlanOfferItem[]
}

/** What each paid plan adds, in display order. Starter has no card. */
const PLAN_OFFERS: Partial<Record<ShopifyPlanId, PlanOffer>> = {
  lite: {
    exact: true,
    includes: null,
    items: ['confirmation', 'branding', 'tags', 'dashboard'],
  },
  basic: {
    exact: false,
    includes: 'lite',
    items: ['reminders', 'thankYou', 'deposits', 'ownNumber'],
  },
  pro: { exact: false, includes: 'basic', items: ['shipping', 'unlimited'] },
  business: {
    exact: false,
    includes: 'pro',
    items: ['priority', 'unlimited'],
  },
}

const OWN_NUMBER_ITEMS: ReadonlySet<PlanOfferItem> = new Set([
  'ownNumber',
  'unlimited',
])

/**
 * A plan's card content. Own-number lines are left out while the store isn't
 * offered its own number.
 */
export function planOffer(
  planId: ShopifyPlanId,
  options: { showsOwnNumber: boolean }
): PlanOffer | null {
  const offer = PLAN_OFFERS[planId]
  if (!offer) return null
  return options.showsOwnNumber
    ? offer
    : {
        ...offer,
        items: offer.items.filter((item) => !OWN_NUMBER_ITEMS.has(item)),
      }
}

/** Counts always use Western digits, whatever the locale. */
export function formatMessageCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

const LEFT_TO_RIGHT_ISOLATE = String.fromCharCode(0x2066)
const POP_DIRECTIONAL_ISOLATE = String.fromCharCode(0x2069)

/**
 * `<bdi dir="ltr">` for a price that has to travel inside a plain string (a
 * Polaris action label, an interpolated message), so it never reorders in
 * Arabic.
 */
export function isolateLtr(text: string): string {
  return `${LEFT_TO_RIGHT_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}`
}
