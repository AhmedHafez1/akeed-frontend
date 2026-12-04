'use client'

import { useId } from 'react'
import { BlockStack, InlineGrid, Spinner, Text } from '@shopify/polaris'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { formatMessageCount } from '@/features/billing/domain/planPresentation'
import type { useShopifyPlanUpgrade } from '@/features/billing/domain/useShopifyPlanUpgrade'
import { getFormatLocale } from '@/shared/lib/locale'
import { BillingErrorBanner } from './BillingErrorBanner'
import { PlanCard, RADIO_SURFACE_CLASS, radioSurface } from './PlanCard'

/** One Shopify picker shared by onboarding and the existing upgrade modal. */
export function ShopifyPlanPicker({
  upgrade,
  ownNumberPresence,
}: {
  upgrade: ReturnType<typeof useShopifyPlanUpgrade>
  ownNumberPresence: { visible: boolean; connected: boolean }
}) {
  const groupName = useId()
  const t = useTranslations('embeddedOnboarding')
  const tPlans = useTranslations('billing.embeddedPlans')
  const format = useFormatter()
  const locale = useLocale()
  const starter = upgrade.isFreePlanClaimed ? null : upgrade.starterPlan
  const selectedPlan = upgrade.paidPlans.find(
    (plan) => plan.id === upgrade.selectedPlanId
  )
  const resetDate =
    upgrade.waitForReset &&
    upgrade.periodEnd &&
    Number.isFinite(Date.parse(upgrade.periodEnd))
      ? new Intl.DateTimeFormat(`${getFormatLocale(locale)}-u-nu-latn`, {
          dateStyle: 'long',
          timeZone: 'UTC',
        }).format(new Date(upgrade.periodEnd))
      : null
  if (upgrade.isLoading)
    return <Spinner accessibilityLabel={tPlans('heading')} />
  if (upgrade.loadError)
    return (
      <BillingErrorBanner
        message={t('billingActivationError')}
        retryLabel={t('billingTryAgain')}
        onRetry={upgrade.retryPlans}
      />
    )
  return (
    <BlockStack gap="400">
      {upgrade.error && (
        <BillingErrorBanner
          message={upgrade.error}
          retryLabel={t('billingTryAgain')}
          onRetry={upgrade.clearError}
        />
      )}
      {!upgrade.canManageBilling ? (
        <Text as="p">{t('billingManagementUnavailable')}</Text>
      ) : (
        <>
          <Text as="h2" variant="headingLg">
            {tPlans('heading')}
          </Text>
          <div role="radiogroup" aria-label={tPlans('plansLabel')}>
            <BlockStack gap="300">
              <InlineGrid columns={{ xs: 1, md: 2, lg: 4 }} gap="300">
                {upgrade.paidPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    groupName={groupName}
                    isSelected={upgrade.selectedPlanId === plan.id}
                    isCurrent={upgrade.currentPlanId === plan.id}
                    showsOwnNumber={ownNumberPresence.visible}
                    onSelect={upgrade.setSelectedPlanId}
                  />
                ))}
              </InlineGrid>
              {starter && (
                <label
                  className={`flex items-center gap-3 px-4 py-3 ${RADIO_SURFACE_CLASS}`}
                  style={radioSurface(upgrade.selectedPlanId === starter.id)}
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={starter.id}
                    checked={upgrade.selectedPlanId === starter.id}
                    onChange={() => upgrade.setSelectedPlanId(starter.id)}
                    className="m-0 h-[18px] w-[18px] shrink-0 cursor-pointer"
                    style={{ accentColor: 'var(--p-color-bg-fill-brand)' }}
                  />
                  <Text as="span">
                    {tPlans('starterRow', {
                      count: formatMessageCount(starter.includedVerifications),
                    })}
                  </Text>
                </label>
              )}
            </BlockStack>
          </div>
          {upgrade.isRenewal && <Text as="p">{tPlans('renewNote')}</Text>}
          {resetDate && selectedPlan && (
            <Text as="p">
              {tPlans('renews', {
                date: resetDate,
                limit: formatMessageCount(selectedPlan.includedVerifications),
              })}
            </Text>
          )}
          {upgrade.paidCheckoutDeferred && upgrade.paidThroughAt && (
            <Text as="p">
              {tPlans('paidThroughCheckoutDeferred', {
                date: format.dateTime(new Date(upgrade.paidThroughAt), {
                  dateStyle: 'long',
                }),
              })}
            </Text>
          )}
          <Text as="p" tone="subdued">
            {tPlans('rulesLine')}
            {upgrade.isFreePlanClaimed && ` ${tPlans('freeUsed')}`}
          </Text>
        </>
      )}
    </BlockStack>
  )
}
