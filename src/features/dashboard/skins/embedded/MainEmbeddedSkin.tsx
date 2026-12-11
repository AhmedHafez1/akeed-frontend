'use client'

import { Suspense, useCallback, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Banner, BlockStack, Page } from '@shopify/polaris'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  ExtraMessagesBanner,
  ExtraMessagesMeter,
  extraMessagesBanner,
  isPausedBanner,
  useExtraMessages,
  useShopifySubscribe,
} from '@/features/billing'
import { TipBannerEmbedded, useTipCards } from '@/features/tips'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { useIdlePreload } from '@/shared/hooks/useLazyMount'
import { resolveEmbeddedContextFromSearch } from '@/shared/lib/embedded-context'
import { resolveMainTab } from '../../domain/mainTabs'
import {
  rangeParam,
  resolveConfirmationsTab,
  resolveDashboardRange,
} from '../../domain/confirmationsUrlState'
import { DASHBOARD_DATE_RANGE_IDS } from '../../domain/verificationFilters'
import type { DashboardStatsDateRange } from '../../model/dashboard.model'
import type { DateRangeFilterOption } from '../../domain/dashboard.types'
import { DashboardActivationSection } from './components/DashboardActivationSection'
import {
  LazyUpgradePlansModal,
  loadPlansModal,
} from './components/LazyUpgradePlansModal'
import { HeaderTools } from './components/header/HeaderTools'
import { EmbeddedPageHeader } from './components/overview/EmbeddedPageHeader'
import { MainTabsTitle } from './components/MainTabsTitle'
import { MetricsPlaceholder } from './components/MetricsPlaceholder'
import { ReviewPromptCard } from './components/ReviewPromptCard'
import { useDashboardActivation } from '../../domain/useDashboardActivation'
import { useHeaderPanels } from '../../domain/useHeaderPanels'
import { useMessageUsage } from '../../domain/useMessageUsage'
import { useReviewPrompt } from '../../domain/useReviewPrompt'
import { isNeedsActionReasonFilter } from '../../model/dashboard.model'
import { BlockedOrdersBanner } from './components/overview/BlockedOrdersBanner'
import { DashboardEmbeddedShellSkeleton } from './DashboardEmbeddedShellSkeleton'
import {
  loadConfirmationsView,
  loadMainView,
  loadOverviewView,
} from './mainLoaders'

// Each view loads when first shown.
const OverviewEmbedded = dynamic(() =>
  loadOverviewView().then((mod) => mod.OverviewEmbedded)
)
const ConfirmationsEmbedded = dynamic(() =>
  loadConfirmationsView().then((mod) => mod.ConfirmationsEmbedded)
)

/**
 * The embedded app's main page: the dashboard and the confirmations list as
 * two views sharing one period, switched from the page title. Tab, period and the confirmations filter live
 * in the URL, so "كل الطلبات" can link straight to the needs-action list and a
 * reload lands where the merchant was.
 */
export function MainEmbeddedSkin() {
  const t = useTranslations('dashboard')
  const tTips = useTranslations('tips')
  const { shopify } = useAkeedMode()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeTab = resolveMainTab(searchParams.get('tab'))
  // The other view and the plan picker load once the page is idle, so
  // switching or opening does not wait.
  const preloadLater = useCallback(
    () =>
      Promise.all([
        loadMainView(activeTab === 'metrics' ? 'confirmations' : 'metrics'),
        loadPlansModal(),
      ]),
    [activeTab]
  )
  useIdlePreload(preloadLater)
  const period = resolveDashboardRange(searchParams.get('range'))
  const confirmationsTab = resolveConfirmationsTab(searchParams.get('filter'))
  /** An order whose details open on arrival ("Handle request"). */
  const openId = searchParams.get('open') ?? undefined
  const reasonParam = searchParams.get('reason')
  const needsActionReason = isNeedsActionReasonFilter(reasonParam)
    ? reasonParam
    : undefined

  const activation = useDashboardActivation()
  const allowEarlyRenew =
    activation.isLoaded &&
    (activation.state?.billingCheckoutMode ?? 'legacy') === 'legacy'
  const showActivation = activation.isLoaded && activation.isFirstRun
  // Asked only once the store is past setup, never beside the first-run panel
  // and never in the moment before that state is known.
  const showReviewPrompt = activation.isLoaded && !activation.isFirstRun
  // One prompt for both tabs, so it is recorded as shown once per page and
  // its thank-you state survives a tab switch.
  const reviewPrompt = useReviewPrompt(showReviewPrompt)
  const reviewPromptCard = (
    <ReviewPromptCard
      status={reviewPrompt.status}
      results={reviewPrompt.results}
      requesting={reviewPrompt.requesting}
      onRate={reviewPrompt.rate}
      onNotNow={reviewPrompt.notNow}
      onSeeReview={reviewPrompt.seeReview}
    />
  )

  // Tips, usage and the plan picker belong to the page, not to a tab: both
  // tabs show the same count and open the same picker, and a tip counts as
  // viewed once per page however often its panel reopens.
  const panels = useHeaderPanels(activeTab)
  const tips = useTipCards({
    mode: 'embedded',
    enabled: activation.isLoaded,
    onDismissError: () =>
      shopify?.toast.show(tTips('dismissError'), { isError: true }),
  })
  const usage = useMessageUsage(period, activation.state?.billingPlanId)
  const hostParam = resolveEmbeddedContextFromSearch(searchParams).hostParam
  const [plansReturnFocus, setPlansReturnFocus] = useState<{
    target: HTMLElement | null
  } | null>(null)
  const openPlans = (target?: HTMLElement | null) =>
    setPlansReturnFocus({
      target:
        target ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null),
    })
  // A paid store on Shopify's own plan page chooses its plan there; showing
  // Akeed's cards first would make it choose twice.
  const state = activation.state
  const canSubscribe = state?.permissions?.canUpdateConfiguration
  const hostedPricing = state?.billingCheckoutMode === 'hosted'
  const paidPlanId = state?.sendingAvailability?.currentPlanId
  const shopifyPlans = useShopifySubscribe(hostParam)
  const choosePlan = (target?: HTMLElement | null) => {
    if (hostedPricing && paidPlanId && paidPlanId !== 'starter')
      void shopifyPlans.subscribe(paidPlanId)
    else openPlans(target)
  }
  const extra = useExtraMessages({ enabled: hostedPricing })
  const extraKind =
    state?.sendingAvailability?.reason === 'billing_not_active'
      ? null
      : extraMessagesBanner(extra.view)
  const extraBanner =
    extraKind && extra.view ? (
      <ExtraMessagesBanner
        kind={extraKind}
        view={extra.view}
        isSaving={extra.isSaving}
        canEdit={canSubscribe === true}
        onSwitchOn={extra.switchOn}
        onDismiss={extra.dismissPrompt}
        onChangeLimit={activation.openPlanSettings}
        onUpgrade={() => choosePlan()}
      />
    ) : null
  const extraPausesConfirmations = isPausedBanner(extraKind)
  const extraMeter =
    extra.view?.enabled && !extra.view.inTrial ? (
      <ExtraMessagesMeter view={extra.view} />
    ) : undefined
  const closePlans = () => {
    const target = plansReturnFocus?.target
    setPlansReturnFocus(null)
    // The panel's button is gone by now; the usage trigger is stable.
    requestAnimationFrame(() =>
      (target?.isConnected ? target : panels.usageTriggerRef.current)?.focus()
    )
  }

  const headerActions = (
    <HeaderTools
      panels={panels}
      usage={usage}
      tips={{
        cards: tips.cards,
        canDismiss: tips.canDismiss,
        onSeen: tips.onSeen,
        onAction: tips.onAction,
        onDismiss: tips.onDismiss,
      }}
      extraMeter={extraMeter}
      extraCarriesOn={Boolean(extraMeter) && !extraPausesConfirmations}
      onChoosePlan={() => choosePlan(panels.usageTriggerRef.current)}
    />
  )

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key)
        else next.set(key, value)
      }
      router.push(`${pathname}?${next.toString()}`)
    },
    [pathname, router, searchParams]
  )

  const periodOptions = useMemo<ReadonlyArray<DateRangeFilterOption>>(
    () =>
      DASHBOARD_DATE_RANGE_IDS.map((id) => ({
        id,
        label: t(`filters.dateRange.${id}`),
      })),
    [t]
  )

  const onPeriodChange = (next: DashboardStatsDateRange) =>
    updateParams({ range: rangeParam(next) })

  const renderTitle = (needsActionCount: number | null) => (
    <MainTabsTitle
      active={activeTab}
      onSelect={(tab) => updateParams({ tab })}
      needsActionCount={needsActionCount}
    />
  )
  return (
    // Polaris caps a page at 998px, which crowds the nine-column table. Both
    // views share one 1320px width, so switching never moves the page edges.
    <Page fullWidth>
      <div className="mx-auto w-full max-w-330">
        <BlockStack gap="500">
          <TipBannerEmbedded
            view={tips.banner}
            canDismiss={tips.canDismiss}
            onSeen={tips.onSeen}
            onAction={tips.onAction}
            onDismiss={tips.onDismiss}
          />
          {shopifyPlans.error && (
            <Banner tone="critical" onDismiss={shopifyPlans.clearError}>
              <p>{shopifyPlans.error}</p>
            </Banner>
          )}
          {(activation.showLiveBanner || activation.showPausedBanner) && (
            <DashboardActivationSection activation={activation} />
          )}
          <Suspense
            fallback={
              <DashboardEmbeddedShellSkeleton
                variant={activeTab === 'metrics' ? 'stats' : 'confirmations'}
                bare
              />
            }
          >
            {activeTab === 'metrics' ? (
              showActivation ? (
                <>
                  <BlockedOrdersBanner
                    capacity={null}
                    availability={activation.state?.sendingAvailability}
                    allowEarlyRenew={allowEarlyRenew}
                    canSubscribe={
                      activation.state?.permissions?.canUpdateConfiguration
                    }
                    timeZone="UTC"
                    hostParam={hostParam}
                    onChoosePlan={() => choosePlan()}
                  />
                  <EmbeddedPageHeader
                    title={renderTitle(null)}
                    actions={headerActions}
                  />
                  <MetricsPlaceholder
                    title={t('activation.metricsPlaceholder.title')}
                    body={t('activation.metricsPlaceholder.body')}
                  />
                </>
              ) : (
                <OverviewEmbedded
                  availability={activation.state?.sendingAvailability}
                  allowEarlyRenew={allowEarlyRenew}
                  canSubscribe={
                    activation.state?.permissions?.canUpdateConfiguration
                  }
                  period={period}
                  periodOptions={periodOptions}
                  onPeriodChange={onPeriodChange}
                  renderTitle={renderTitle}
                  headerActions={headerActions}
                  afterHeader={reviewPromptCard}
                  extraMessagesBanner={extraBanner}
                  hideCapacityWarning={extraPausesConfirmations}
                  onChoosePlan={() => choosePlan()}
                  onEditSettings={activation.openQuietHours}
                  onViewNeedsAction={(reason) =>
                    updateParams({
                      tab: 'confirmations',
                      filter: 'needs_action',
                      reason: reason ?? null,
                    })
                  }
                  onHandleChangeRequest={(verificationId) =>
                    updateParams({
                      tab: 'confirmations',
                      filter: 'change_requested',
                      open: verificationId,
                    })
                  }
                  onOpenNeedsAction={(verificationId) =>
                    updateParams({
                      tab: 'confirmations',
                      filter: 'needs_action',
                      open: verificationId,
                    })
                  }
                />
              )
            ) : (
              <ConfirmationsEmbedded
                availability={activation.state?.sendingAvailability}
                allowEarlyRenew={allowEarlyRenew}
                canSubscribe={
                  activation.state?.permissions?.canUpdateConfiguration
                }
                period={period}
                periodOptions={periodOptions}
                onPeriodChange={onPeriodChange}
                title={renderTitle(null)}
                headerActions={headerActions}
                afterHeader={reviewPromptCard}
                extraMessagesBanner={extraBanner}
                hideCapacityWarning={extraPausesConfirmations}
                onChoosePlan={() => choosePlan()}
                tab={confirmationsTab}
                reason={needsActionReason}
                onEditSettings={activation.openQuietHours}
                onTabChange={(next) =>
                  updateParams({
                    filter: next === 'all' ? null : next,
                    reason: null,
                    open: null,
                  })
                }
                openId={openId}
                onCloseDetails={() => updateParams({ open: null })}
              />
            )}
          </Suspense>
        </BlockStack>
      </div>
      <LazyUpgradePlansModal
        preferredPlanId={
          activation.state?.sendingAvailability?.currentPlanId
            ? null
            : activation.state?.sendingAvailability?.lastPlanId
        }
        open={plansReturnFocus !== null}
        title={t('overview.credits.plansModalTitle')}
        hostParam={hostParam}
        onClose={closePlans}
      />
    </Page>
  )
}
