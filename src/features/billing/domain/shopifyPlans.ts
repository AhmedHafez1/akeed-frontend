import { PLAN_IDS, type PlanId } from '@/shared/types/planFeatures'
import type { BillingCheckoutMode } from '@/shared/types/billingCheckout'

/**
 * Shopify subscription plans as the embedded app offers them. Onboarding no
 * longer picks a plan (Starter is granted at setup), so these live with
 * billing and are shown from the dashboard when usage or a reinstall calls for
 * them.
 */
export const SHOPIFY_PLAN_IDS = PLAN_IDS

export type ShopifyPlanId = PlanId

export interface ShopifyPlanConfig {
  id: ShopifyPlanId
  name: string
  amount: number
  currencyCode: string
  includedVerifications: number
  /** The separate own-number allowance; absent from older API responses. */
  ownNumberIncludedVerifications?: number
  /**
   * The Akeed allowance depends on the merchant's country; the API has
   * already set `includedVerifications` to this store's own.
   */
  allowanceVariesByCountry?: boolean
  /** Own-number messages are shown as unlimited (Pro and Scale). */
  ownNumberUnlimited?: boolean
  /** The price of one extra message, in USD micro-dollars; paid plans only. */
  extraMessageRateMicros?: number
}

export interface ShopifyPlansResponse {
  billingManagement?: { mode: 'shopify' | 'manual'; canManageBilling: boolean }
  billingCheckoutMode?: BillingCheckoutMode
  /** Calendar date when the current paid allowance resets (YYYY-MM-DD). */
  periodEnd?: string | null
  plans: ShopifyPlanConfig[]
  isFreePlanClaimed: boolean
  /** The plan the store pays for now; null while no plan is active. */
  currentPlanId?: ShopifyPlanId | null
  /**
   * While the store uses days it paid for before a reinstall (no Shopify
   * subscription yet): when they end. Subscribing now is charged from then.
   */
  paidThroughAt?: string | null
}

/**
 * A plan ready to render: the API's price and allowance with the translated
 * name in place of Shopify's invoice name.
 */
export type ShopifyPlanCard = ShopifyPlanConfig
