import type {
  PlanFeature,
  PlanFeatureMap,
  PlanId,
} from '@/shared/types/planFeatures'

/**
 * The plan to offer when the store's plan does not include a feature, or null
 * when the feature is open (always on standalone, and while the settings carry
 * no plan facts).
 */
export function lockedPlanFor(
  planFeatures: PlanFeatureMap | undefined,
  feature: PlanFeature
): PlanId | null {
  const access = planFeatures?.[feature]
  if (!access || access.available) return null
  return access.requiredPlanId ?? 'basic'
}
