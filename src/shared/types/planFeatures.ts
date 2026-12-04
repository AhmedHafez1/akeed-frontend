/** The Shopify plan ids, cheapest first. Standalone stores also carry `starter`. */
export const PLAN_IDS = ['starter', 'lite', 'basic', 'pro', 'business'] as const

export type PlanId = (typeof PLAN_IDS)[number]

/** Features a Shopify plan unlocks. Confirmation is on every plan. */
export const PLAN_FEATURES = [
  'reminder',
  'thank_you',
  'deposits',
  'own_number',
  'shipping',
] as const

export type PlanFeature = (typeof PLAN_FEATURES)[number]

/** Whether the store's plan includes a feature, and the plan to offer if not. */
export interface PlanFeatureAccess {
  available: boolean
  requiredPlanId: PlanId | null
}

export type PlanFeatureMap = Record<PlanFeature, PlanFeatureAccess>
