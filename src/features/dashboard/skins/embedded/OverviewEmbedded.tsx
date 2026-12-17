'use client'

import type { ReactNode } from 'react'
import dynamic from 'next/dynamic'
import {
  Banner,
  BlockStack,
  Button,
  Card,
  InlineGrid,
  SkeletonBodyText,
  SkeletonDisplayText,
  Text,
} from '@shopify/polaris'
import { useSearchParams } from 'next/navigation'
import { useIdlePreload, useLazyMount } from '@/shared/hooks/useLazyMount'
import { useTranslations } from 'next-intl'
import { resolveEmbeddedContextFromSearch } from '@/shared/lib/embedded-context'
import { useDashboardOverview } from '../../domain/useDashboardOverview'
import { useNeedsActionFilter } from '../../domain/useNeedsActionFilter'
import type { NeedsActionReasonFilter } from '../../model/dashboard.model'
import { useManualConfirmation } from '../../domain/useManualConfirmation'
import type { DateRangeFilterOption } from '../../domain/dashboard.types'
import type { DashboardStatsDateRange } from '../../model/dashboard.model'
import { BlockedOrdersBanner } from './components/overview/BlockedOrdersBanner'
import { EmbeddedPageHeader } from './components/overview/EmbeddedPageHeader'
import { KpiCards } from './components/overview/KpiCards'
import { MessageFlowCard } from './components/overview/MessageFlowCard'
import { NeedsActionCard } from './components/overview/NeedsActionCard'
import { SettingsStatusLine } from './components/overview/SettingsStatusLine'

// Opened on demand: mounts the first time an order is confirmed by hand.
// Its code is fetched once the page is idle.
const loadManualConfirmModal = () =>
  import('./components/shared/ManualConfirmModal')
const ManualConfirmModal = dynamic(() =>
  loadManualConfirmModal().then((mod) => mod.ManualConfirmModal)
)

function OverviewSkeleton() {
  return (
    <BlockStack gap="400">
      <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
        {[0, 1, 2].map((key) => (
          <Card key={key}>
            <BlockStack gap="300">
              <SkeletonBodyText lines={1} />
              <SkeletonDisplayText size="large" />
              <SkeletonBodyText lines={1} />
            </BlockStack>
          </Card>
        ))}
      </InlineGrid>
      <Card>
        <SkeletonBodyText lines={6} />
      </Card>
      <Card>
        <SkeletonBodyText lines={5} />
      </Card>
    </BlockStack>
  )
}

interface OverviewEmbeddedProps {
  availability?: import('@/shared/types/sendingAvailability').SendingAvailability
  canSubscribe?: boolean
  allowEarlyRenew?: boolean
  period: DashboardStatsDateRange
  periodOptions: ReadonlyArray<DateRangeFilterOption>
  onPeriodChange: (period: DashboardStatsDateRange) => void
  /** The main tabs, given the number of orders waiting on the merchant. */
  renderTitle: (needsActionCount: number | null) => ReactNode
  /** Tips and usage, before the period select. */
  headerActions?: ReactNode
  /** Shown under the page header, above everything else. */
  afterHeader?: ReactNode
  onChoosePlan: () => void
  onEditSettings: () => void
  /** The extra-message banner, shown where capacity warnings go. */
  extraMessagesBanner?: ReactNode
  /** The extra-message banner already says confirmations are paused. */
  hideCapacityWarning?: boolean
  /** Opens the Needs action list, narrowed to a reason when one is chosen. */
  onViewNeedsAction: (reason?: NeedsActionReasonFilter) => void
  onHandleChangeRequest: (verificationId: string) => void
  /** Opens a waiting order's details on the Confirmations page. */
  onOpenNeedsAction: (verificationId: string) => void
}

/** The embedded dashboard: settings, warnings, three KPIs, actions, the funnel. */
export function OverviewEmbedded({
  availability,
  canSubscribe,
  allowEarlyRenew,
  period,
  periodOptions,
  onPeriodChange,
  renderTitle,
  headerActions,
  afterHeader,
  onChoosePlan,
  onEditSettings,
  extraMessagesBanner,
  hideCapacityWarning = false,
  onViewNeedsAction,
  onHandleChangeRequest,
  onOpenNeedsAction,
}: OverviewEmbeddedProps) {
  const t = useTranslations('dashboard.overview')
  const searchParams = useSearchParams()
  const { overview, isLoading, isError, retry } = useDashboardOverview(period)
  const needsFilter = useNeedsActionFilter(period, overview)
  const confirmation = useManualConfirmation()
  const confirmMounted = useLazyMount(confirmation.target !== null)
  useIdlePreload(loadManualConfirmModal)
  const embeddedContext = resolveEmbeddedContextFromSearch(searchParams)

  return (
    <BlockStack gap="500">
      <EmbeddedPageHeader
        title={renderTitle(overview?.needs_action.count ?? null)}
        subtitle={
          overview ? (
            <SettingsStatusLine
              settings={overview.settings}
              onEdit={onEditSettings}
            />
          ) : undefined
        }
        actions={headerActions}
        periodControl={{
          label: t('periodInlineLabel'),
          value: period,
          options: periodOptions,
          onChange: onPeriodChange,
        }}
      />

      {afterHeader}
      {extraMessagesBanner}
      {!hideCapacityWarning && (
        <BlockedOrdersBanner
          availability={availability}
          canSubscribe={canSubscribe}
          allowEarlyRenew={allowEarlyRenew}
          capacity={overview?.capacity}
          timeZone={overview?.reporting_timezone ?? 'UTC'}
          hostParam={embeddedContext.hostParam}
          onChoosePlan={onChoosePlan}
        />
      )}

      {confirmation.feedback && (
        <Banner
          tone={confirmation.feedback.tone}
          onDismiss={confirmation.dismissFeedback}
        >
          <p>
            {confirmation.feedback.tone === 'success'
              ? t('needsAction.confirmDialog.success', {
                  order: confirmation.feedback.orderLabel,
                })
              : t('needsAction.confirmDialog.error')}
          </p>
        </Banner>
      )}

      {isLoading ? (
        <OverviewSkeleton />
      ) : isError || !overview ? (
        <Banner tone="critical" title={t('error.title')}>
          <BlockStack gap="200" inlineAlign="start">
            <Text as="p">{t('unavailable')}</Text>
            <Button onClick={retry}>{t('error.retry')}</Button>
          </BlockStack>
        </Banner>
      ) : (
        <BlockStack gap="400">
          <KpiCards
            kpis={overview.kpis}
            savings={overview.savings}
            canEditSavings={overview.permissions?.can_edit_settings === true}
          />
          <NeedsActionCard
            needsAction={needsFilter.needsAction ?? overview.needs_action}
            receiptsToReview={needsFilter.receiptsToReview}
            reason={needsFilter.reason}
            isFiltering={needsFilter.isFiltering}
            onReasonChange={needsFilter.setReason}
            timeZone={overview.reporting_timezone}
            canConfirm={overview.permissions?.can_confirm_orders === true}
            onRequestConfirm={confirmation.request}
            onViewAll={() => onViewNeedsAction(needsFilter.reason ?? undefined)}
            onHandle={onHandleChangeRequest}
            onOpenDetails={onOpenNeedsAction}
          />
          <MessageFlowCard
            funnel={overview.funnel}
            replySeconds={overview.reply_time?.median_seconds ?? null}
          />
        </BlockStack>
      )}

      {confirmMounted && (
        <ManualConfirmModal
          target={confirmation.target}
          isConfirming={confirmation.isConfirming}
          onConfirm={() => void confirmation.confirm()}
          onDismiss={confirmation.dismiss}
        />
      )}
    </BlockStack>
  )
}
