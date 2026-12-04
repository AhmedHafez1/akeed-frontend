'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { Icon, InlineStack, Link, Text } from '@shopify/polaris'
import { LockIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { PLAN_NAME_KEYS } from '@/features/billing'
import type { PlanId } from '@/shared/types/planFeatures'

const PlanUpgradeContext = createContext<(() => void) | null>(null)

export function usePlanUpgrade() {
  return useContext(PlanUpgradeContext)
}

/** Gives every lock line on the settings page the way to the Plan tab. */
export function PlanUpgradeProvider({
  onUpgrade,
  children,
}: {
  onUpgrade: () => void
  children: ReactNode
}) {
  return (
    <PlanUpgradeContext.Provider value={onUpgrade}>
      {children}
    </PlanUpgradeContext.Provider>
  )
}

/** The translated plan name, such as "Basic" or "الأساسية". */
export function usePlanName() {
  const tNames = useTranslations('embeddedOnboarding')
  return (planId: PlanId) => tNames(PLAN_NAME_KEYS[planId])
}

/**
 * The line under a control the store's plan does not include: a lock, the
 * plan that includes it, and a link to the Plan tab.
 */
export function PlanLockLine({ planId }: { planId: PlanId }) {
  const t = useTranslations('settings.embedded.planLock')
  const planName = usePlanName()
  const onUpgrade = usePlanUpgrade()
  return (
    <InlineStack as="span" gap="150" blockAlign="center" wrap={false}>
      <span className="inline-flex size-4">
        <Icon source={LockIcon} tone="subdued" />
      </span>
      <Text as="span" tone="subdued">
        {t('plan', { plan: planName(planId) })}
      </Text>
      {onUpgrade && (
        <Link onClick={onUpgrade} removeUnderline>
          {t('upgrade')}
        </Link>
      )}
    </InlineStack>
  )
}
