'use client'

import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { queryKeys } from '@/shared/query/keys'
import { fetchShopifyPlans } from '../api/shopifyPlansApi'
import { PLAN_NAME_KEYS } from './planPresentation'
import type { ShopifyPlanCard, ShopifyPlanId } from './shopifyPlans'
import { useShopifySubscribe } from './useShopifySubscribe'

/**
 * Plan choice for an embedded store after onboarding: the plans with their
 * translated names, the store's current plan and free-plan eligibility, and
 * activation through Shopify's approval page. The next plan up from the
 * current one is selected until the merchant picks another (the cheapest paid
 * plan with none, the current one on the top plan). Legacy checkout can
 * renew the current paid plan early. During a paid-through period, choosing
 * that plan starts a subscription rather than renewing a live one.
 */
export function useShopifyPlanUpgrade(options: {
  enabled: boolean
  hostParam: string | null
  preferredPlanId?: ShopifyPlanId | null
}) {
  const t = useTranslations('embeddedOnboarding')
  const [chosenPlanId, setSelectedPlanId] = useState<ShopifyPlanId | null>(null)
  const { subscribe, isSubscribing, error, clearError } = useShopifySubscribe(
    options.hostParam
  )

  const plansQuery = useQuery({
    queryKey: [...queryKeys.billing.all, 'shopify-plans'],
    queryFn: ({ signal }) => fetchShopifyPlans(signal),
    enabled: options.enabled,
  })

  const response = plansQuery.data
  const isFreePlanClaimed = response?.isFreePlanClaimed ?? true
  const currentPlanId = response?.currentPlanId ?? null
  const paidThroughAt = response?.paidThroughAt ?? null
  const canManageBilling =
    response?.billingManagement?.mode === 'shopify' &&
    response.billingManagement.canManageBilling === true

  const plans = useMemo<ShopifyPlanCard[]>(
    () =>
      (response?.plans ?? []).map((plan) => ({
        ...plan,
        name: t(PLAN_NAME_KEYS[plan.id]),
      })),
    [response?.plans, t]
  )
  const paidPlans = useMemo(
    () =>
      plans
        .filter((plan) => plan.amount > 0)
        .sort((a, b) => a.includedVerifications - b.includedVerifications),
    [plans]
  )
  const starterPlan = plans.find((plan) => plan.amount === 0) ?? null
  const currentPaidIndex = paidPlans.findIndex(
    (plan) => plan.id === currentPlanId
  )
  // A store without a paid plan starts on Basic, the plan with every
  // confirmation feature; Lite stays one click away.
  const defaultPlanId =
    currentPaidIndex < 0
      ? (paidPlans.find((plan) => plan.id === 'basic') ?? paidPlans[0])?.id
      : (paidPlans[currentPaidIndex + 1] ?? paidPlans[currentPaidIndex]).id
  const preferred =
    !currentPlanId &&
    paidPlans.some((plan) => plan.id === options.preferredPlanId)
      ? options.preferredPlanId
      : null
  const selectedPlanId = chosenPlanId ?? preferred ?? defaultPlanId ?? null
  const selectedLivePaidPlan =
    !paidThroughAt && currentPaidIndex >= 0 && selectedPlanId === currentPlanId
  const checkoutMode = response?.billingCheckoutMode ?? 'legacy'
  const isRenewal = selectedLivePaidPlan && checkoutMode === 'legacy'
  const waitForReset = selectedLivePaidPlan && checkoutMode !== 'legacy'
  // Shopify's plan page charges from the day of subscribing, even while
  // paid-through days remain; the merchant may still choose to.
  const paidThroughChargesNow =
    Boolean(paidThroughAt) && checkoutMode !== 'legacy'
  const checkoutBlocked = waitForReset
  const canActivate =
    canManageBilling && Boolean(selectedPlanId) && !checkoutBlocked
  const isKeepingPaidPlan =
    Boolean(paidThroughAt) &&
    selectedPlanId === currentPlanId &&
    checkoutMode === 'legacy'

  const activate = useCallback(async () => {
    if (!canActivate || !selectedPlanId) return
    await subscribe(selectedPlanId, { renew: isRenewal })
  }, [canActivate, isRenewal, selectedPlanId, subscribe])

  return {
    plans,
    paidPlans,
    starterPlan,
    isLoading: plansQuery.isLoading,
    loadError: plansQuery.isError,
    retryPlans: () => void plansQuery.refetch(),
    isFreePlanClaimed,
    canManageBilling,
    canActivate,
    checkoutBlocked,
    currentPlanId,
    periodEnd: response?.periodEnd ?? null,
    paidThroughAt,
    paidThroughChargesNow,
    isKeepingPaidPlan,
    selectedPlanId,
    setSelectedPlanId,
    isRenewal,
    waitForReset,
    isActivating: isSubscribing,
    error,
    clearError,
    activate,
  }
}
