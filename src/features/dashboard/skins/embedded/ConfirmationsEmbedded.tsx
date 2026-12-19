'use client'

import {
  useCustomerMessages,
  useMessageFilter,
} from '@/features/dashboard/domain/useCustomerMessages'
import {
  MessageHeader,
  MessageFilterBar,
} from '@/features/dashboard/components/MessageControls'
import { CustomerMessagesViewer } from '@/features/dashboard/components/CustomerMessagesViewer'
import { useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Icon,
  Modal,
  Tabs,
  Text,
  TextField,
  useBreakpoints,
} from '@shopify/polaris'
import { ExportIcon, SearchIcon } from '@shopify/polaris-icons'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useIdlePreload, useLazyMount } from '@/shared/hooks/useLazyMount'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { resolveEmbeddedContextFromSearch } from '@/shared/lib/embedded-context'
import { CONFIRMATIONS_TABS } from '../../domain/confirmationsUrlState'
import {
  exportErrorKey,
  useConfirmationsExport,
} from '../../domain/useConfirmationsExport'
import { useConfirmationsList } from '../../domain/useConfirmationsList'
import { useManualConfirmation } from '../../domain/useManualConfirmation'
import { useShippingResolve } from '../../domain/useShippingResolve'
import { useHeldOrderRelease } from '../../domain/useHeldOrderRelease'
import { useRiskyOrderActions } from '../../domain/useRiskyOrderActions'
import { formatCount } from '../../lib/orderDisplay'
import type { DateRangeFilterOption } from '../../domain/dashboard.types'
import type {
  ConfirmationsTab,
  DashboardStatsDateRange,
  NeedsActionReasonFilter,
  VerificationItem,
} from '../../model/dashboard.model'
import { ConfirmationsCardList } from './components/confirmations/ConfirmationsCardList'
import { LoadMoreFooter } from './components/confirmations/LoadMoreFooter'
import { ConfirmationsTable } from './components/confirmations/ConfirmationsTable'
import { RowStatusBadge } from './components/confirmations/confirmationRowView'
import { BlockedOrdersBanner } from './components/overview/BlockedOrdersBanner'
import { EmbeddedPageHeader } from './components/overview/EmbeddedPageHeader'
import { SettingsStatusLine } from './components/overview/SettingsStatusLine'
import { OrderCardBox } from './components/shared/OrderCard'
import { VerificationsTableSkeleton } from './components/VerificationsTableSkeleton'

// Opened on demand: each mounts the first time it opens. Their code is
// fetched once the page is idle.
const loadDetailsModal = () =>
  import('./components/confirmations/ConfirmationDetailsModal')
const loadManualConfirmModal = () =>
  import('./components/shared/ManualConfirmModal')
const preloadModals = () =>
  Promise.all([loadDetailsModal(), loadManualConfirmModal()])
const ConfirmationDetailsModal = dynamic(() =>
  loadDetailsModal().then((mod) => mod.ConfirmationDetailsModal)
)
const ManualConfirmModal = dynamic(() =>
  loadManualConfirmModal().then((mod) => mod.ManualConfirmModal)
)

type Feedback = { tone: 'success' | 'critical'; message: string }

interface ConfirmationsEmbeddedProps {
  availability?: import('@/shared/types/sendingAvailability').SendingAvailability
  canSubscribe?: boolean
  allowEarlyRenew?: boolean
  period: DashboardStatsDateRange
  /** The extra-message banner, shown where capacity warnings go. */
  extraMessagesBanner?: ReactNode
  /** The extra-message banner already says confirmations are paused. */
  hideCapacityWarning?: boolean
  periodOptions: ReadonlyArray<DateRangeFilterOption>
  onPeriodChange: (period: DashboardStatsDateRange) => void
  /** The main tabs, standing in for the page title. */
  title: ReactNode
  /** Tips and usage, before the period select. */
  headerActions?: ReactNode
  /** Shown under the page header, above the filters. */
  afterHeader?: ReactNode
  onChoosePlan: () => void
  tab: ConfirmationsTab
  onTabChange: (tab: ConfirmationsTab) => void
  onEditSettings: () => void
  /** Needs action narrowed to one reason (Receipts to review). */
  reason?: NeedsActionReasonFilter
  /** An order whose details open on arrival ("Handle request"). */
  openId?: string
  /** Clears `openId` once its details close. */
  onCloseDetails?: () => void
}

/** Every COD order we messaged, by outcome, searchable and paged. */
// The toolbar's shared look in Shopify: the usage button's light 1px border,
// radius and 13px medium text, so all three controls match.
const EMBEDDED_CONTROL =
  '!rounded-(--p-border-radius-200) !text-(length:--p-font-size-325) !font-(--p-font-weight-medium) [&:not([data-unread])]:!border-(--p-color-border)'

export function ConfirmationsEmbedded({
  availability,
  canSubscribe,
  allowEarlyRenew,
  period,
  extraMessagesBanner,
  hideCapacityWarning = false,
  periodOptions,
  onPeriodChange,
  title,
  headerActions,
  afterHeader,
  onChoosePlan,
  tab,
  reason,
  onTabChange,
  onEditSettings,
  openId,
  onCloseDetails,
}: ConfirmationsEmbeddedProps) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const filter = useMessageFilter()
  const list = useConfirmationsList({
    messages: filter.mode,
    dateRange: period,
    tab,
    reason,
  })
  const messageControls = filter.controls(list.onSearchClear)
  const confirmation = useManualConfirmation()
  const confirmMounted = useLazyMount(confirmation.target !== null)
  useIdlePreload(preloadModals)
  const searchParams = useSearchParams()
  const embeddedContext = resolveEmbeddedContextFromSearch(searchParams)
  // Six columns do not fit a phone; below md each order becomes a card.
  const { mdUp } = useBreakpoints({ defaults: { mdUp: true } })
  const ConfirmationsList = mdUp ? ConfirmationsTable : ConfirmationsCardList
  const [cancelTarget, setCancelTarget] = useState<{
    row: VerificationItem
    orderLabel: string
  } | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [detailsId, setDetailsId] = useState<string | null>(openId ?? null)
  // Looked up on every render so the details follow the row as it updates.
  const messages = useCustomerMessages(list.rows, detailsId)
  const detailsRow = messages.detailsRow
  const detailsMounted = useLazyMount(detailsRow !== null)
  const exporter = useConfirmationsExport({
    tab,
    dateRange: period,
    search: list.search,
  })

  const handleExport = async () => {
    setFeedback(null)
    const result = await exporter.exportList()
    if (result === 'done') return
    setFeedback({
      tone: 'critical',
      message: t(`confirmations.export.${exportErrorKey(result)}`),
    })
  }

  const tabs = CONFIRMATIONS_TABS.map((id) => {
    const count = list.tabCounts?.[id]
    return {
      id: `confirmations-tab-${id}`,
      content: t(`confirmations.tabs.${id}`),
      badge: count === undefined ? undefined : formatCount(count, locale),
      accessibilityLabel:
        count === undefined
          ? t(`confirmations.tabs.${id}`)
          : `${t(`confirmations.tabs.${id}`)} (${formatCount(count, locale)})`,
      panelID: 'confirmations-panel',
    }
  })

  const shippingResolve = useShippingResolve({
    onDone: (message) => setFeedback({ tone: 'success', message }),
    onError: (message) => setFeedback({ tone: 'critical', message }),
  })

  const heldRelease = useHeldOrderRelease({
    onDone: (message) => setFeedback({ tone: 'success', message }),
    onError: (message) => setFeedback({ tone: 'critical', message }),
  })

  const riskyActions = useRiskyOrderActions({
    onDone: (message) => setFeedback({ tone: 'success', message }),
    onError: (message) => setFeedback({ tone: 'critical', message }),
  })

  const handleRetry = async (row: VerificationItem) => {
    setFeedback(null)
    const result = await list.onRetry(row.id, row.order_id)
    setFeedback(
      result.status === 'success'
        ? { tone: 'success', message: t('table.actions.retrySuccess') }
        : { tone: 'critical', message: t('table.actions.retryError') }
    )
  }

  const handleToggleAutoCancel = async (
    row: VerificationItem,
    action: 'exclude' | 'include'
  ) => {
    setFeedback(null)
    const result = await list.onToggleAutoCancel(row.id, action)
    setFeedback(
      result.status === 'success'
        ? {
            tone: 'success',
            message: t(`confirmations.autoCancel.actions.${action}Success`),
          }
        : {
            tone: 'critical',
            message: t(
              result.code === 'AUTO_CANCEL_ALREADY_IN_PROGRESS'
                ? 'confirmations.autoCancel.actions.inProgressError'
                : 'confirmations.autoCancel.actions.error'
            ),
          }
    )
  }

  const handleCancel = async () => {
    if (!cancelTarget) return
    const result = await list.onCancel(cancelTarget.row.id)
    setCancelTarget(null)
    // Embedded stores are Shopify stores, and a merchant cancel there also
    // cancels the Shopify order (restocked, customer not notified).
    setFeedback(
      result.status === 'success'
        ? {
            tone: 'success',
            message: t('table.actions.cancelOrderSuccessShopify', {
              order: cancelTarget.orderLabel,
            }),
          }
        : { tone: 'critical', message: t('table.actions.cancelOrderError') }
    )
  }

  const confirmationFeedback: Feedback | null = confirmation.feedback
    ? confirmation.feedback.tone === 'success'
      ? {
          tone: 'success',
          message: t('overview.needsAction.confirmDialog.success', {
            order: confirmation.feedback.orderLabel,
          }),
        }
      : {
          tone: 'critical',
          message: t('overview.needsAction.confirmDialog.error'),
        }
    : null
  const shownFeedback = confirmationFeedback ?? feedback

  const emptyMessage = list.search
    ? t('confirmations.empty.search', { query: list.search })
    : filter.mode
      ? t('customerMessages.empty')
      : t(`confirmations.empty.${tab}`)

  // On a phone the order cards sit on the page itself, so the toolbar and the
  // loading, error and empty states each bring their own white box.
  const boxed = (content: ReactNode) =>
    mdUp ? content : <OrderCardBox>{content}</OrderCardBox>

  const toolbar = (
    <div className="flex flex-col gap-3 p-3 lg:flex-row lg:items-end lg:justify-between lg:pb-0 lg:shadow-[inset_0_-1px_0_var(--p-color-border)]">
      <div className="akeed-underline-tabs min-w-0 max-lg:-mx-3 max-lg:px-3 max-lg:shadow-[inset_0_-1px_0_var(--p-color-border)]">
        {filter.mode ? (
          <MessageFilterBar filter={messageControls} />
        ) : (
          <Tabs
            tabs={tabs}
            selected={CONFIRMATIONS_TABS.indexOf(tab)}
            onSelect={(index) => onTabChange(CONFIRMATIONS_TABS[index])}
          />
        )}
      </div>
      <div className="flex w-full items-start gap-2 lg:w-auto lg:pb-2">
        <div className="min-w-0 flex-1 lg:w-80 lg:flex-none">
          <TextField
            label={t('confirmations.search.label')}
            labelHidden
            type="search"
            inputMode="tel"
            autoComplete="off"
            placeholder={t('confirmations.search.placeholder')}
            prefix={<Icon source={SearchIcon} tone="subdued" />}
            value={list.searchInput}
            onChange={list.onSearchChange}
            clearButton
            onClearButtonClick={list.onSearchClear}
            maxLength={32}
            error={
              list.isSearchValid ? undefined : t('confirmations.search.invalid')
            }
          />
        </div>
        {!filter.mode && (
          // As tall as the search field beside it, a little wider.
          <div className="akeed-export-button shrink-0">
            <Button
              icon={ExportIcon}
              loading={exporter.isExporting}
              disabled={!list.rows.some((row) => !row.is_test)}
              onClick={() => void handleExport()}
            >
              {t('confirmations.export.button')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )

  const panel = (
    <div
      id="confirmations-panel"
      role={filter.mode ? 'region' : 'tabpanel'}
      aria-busy={list.isFetching}
    >
      {list.isLoading ? (
        boxed(<VerificationsTableSkeleton />)
      ) : list.isError ? (
        boxed(
          <Box padding="400">
            <Banner tone="critical" title={t('confirmations.error.title')}>
              <Button onClick={list.retry}>
                {t('confirmations.error.retry')}
              </Button>
            </Banner>
          </Box>
        )
      ) : list.rows.length === 0 ? (
        boxed(
          <Box padding="800">
            <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
              {emptyMessage}
            </Text>
          </Box>
        )
      ) : (
        <LoadMoreFooter
          hasMore={list.hasNextPage}
          isLoadingMore={list.isFetchingNextPage}
          onLoadMore={list.onLoadMore}
          loadingLabel={t('confirmations.loadingMore')}
        >
          <ConfirmationsList
            rows={list.rows}
            showShipping={list.showShipping}
            timeZone={list.reportingTimezone}
            canWrite={list.canWrite}
            canRetry={list.canRetry}
            actingId={list.actingId}
            handlers={{
              onOpenMessages: messages.open,
              onOpenDetails: (row) => setDetailsId(row.id),
              onRequestConfirm: (row, orderLabel) =>
                confirmation.request({
                  verificationId: row.id,
                  orderLabel,
                }),
              onRequestCancel: (row, orderLabel) =>
                setCancelTarget({ row, orderLabel }),
              onRetry: (row) => void handleRetry(row),
              onToggleAutoCancel: (row, action) =>
                void handleToggleAutoCancel(row, action),
              onMarkShippingDone: (row) => {
                setFeedback(null)
                void shippingResolve.resolve(row.id)
              },
              onSendHeld: (row, orderLabel) => {
                setFeedback(null)
                void heldRelease.release({ verificationId: row.id, orderLabel })
              },
              onHold: (row, orderLabel) => {
                setFeedback(null)
                void riskyActions.hold({
                  verificationId: row.id,
                  orderLabel,
                  onHold: row.status === 'on_hold',
                })
              },
              onRequestDeposit: (row, orderLabel) => {
                setFeedback(null)
                void riskyActions.requestDeposit({
                  verificationId: row.id,
                  orderLabel,
                  onHold: row.status === 'on_hold',
                })
              },
            }}
          />
        </LoadMoreFooter>
      )}
    </div>
  )

  return (
    <BlockStack gap="500">
      <EmbeddedPageHeader
        title={title}
        subtitle={
          list.settings ? (
            <SettingsStatusLine
              settings={list.settings}
              onEdit={onEditSettings}
            />
          ) : (
            t('confirmations.subtitle')
          )
        }
        actions={
          <>
            <MessageHeader
              filter={messageControls}
              appearance={EMBEDDED_CONTROL}
              // On a phone: the icon and the unread count, so the row fits.
              labelClassName="max-md:hidden"
            />
            {headerActions}
          </>
        }
        periodControl={
          filter.mode
            ? undefined
            : {
                label: t('overview.periodInlineLabel'),
                value: period,
                options: periodOptions,
                onChange: onPeriodChange,
              }
        }
      />

      {afterHeader}
      {messages.failed && <p role="alert">{t('customerMessages.saveError')}</p>}

      {extraMessagesBanner}
      {!hideCapacityWarning && (
        <BlockedOrdersBanner
          availability={availability}
          canSubscribe={canSubscribe}
          allowEarlyRenew={allowEarlyRenew}
          capacity={list.capacity}
          timeZone={list.reportingTimezone}
          hostParam={embeddedContext.hostParam}
          onChoosePlan={onChoosePlan}
        />
      )}

      {shownFeedback && (
        <Banner
          tone={shownFeedback.tone}
          onDismiss={() => {
            confirmation.dismissFeedback()
            setFeedback(null)
          }}
        >
          <p>{shownFeedback.message}</p>
        </Banner>
      )}

      {mdUp ? (
        <Card padding="0">
          {toolbar}
          {panel}
        </Card>
      ) : (
        <BlockStack gap="200">
          <OrderCardBox>{toolbar}</OrderCardBox>
          {panel}
        </BlockStack>
      )}

      {messages.active && (
        <CustomerMessagesViewer
          appearance="!bg-[var(--p-color-bg-surface,white)] !text-[var(--p-color-text,#303030)]"
          row={messages.active}
          statusBadge={<RowStatusBadge row={messages.active} />}
          timeZone={list.reportingTimezone}
          onClose={messages.close}
        />
      )}
      {detailsMounted && !messages.active && (
        <ConfirmationDetailsModal
          onOpenMessages={messages.open}
          verification={detailsRow}
          timeZone={list.reportingTimezone}
          onClose={() => {
            messages.closeOrigin()
            setDetailsId(null)
            if (openId) onCloseDetails?.()
          }}
          canAct={list.canWrite}
        />
      )}
      {confirmMounted && (
        <ManualConfirmModal
          target={confirmation.target}
          isConfirming={confirmation.isConfirming}
          onConfirm={() => void confirmation.confirm()}
          onDismiss={confirmation.dismiss}
        />
      )}
      <Modal
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title={t('confirmations.actions.cancelTitle', {
          order: cancelTarget?.orderLabel ?? '',
        })}
        primaryAction={{
          content: t('table.actions.confirmCancelOrder'),
          destructive: true,
          loading: list.actingId !== null,
          onAction: () => void handleCancel(),
        }}
        secondaryActions={[
          {
            content: t('table.actions.keepOrder'),
            onAction: () => setCancelTarget(null),
          },
        ]}
      >
        <Modal.Section>
          <Text as="p" variant="bodyMd">
            {t('table.actions.cancelOrderConfirmDescription')}
          </Text>
        </Modal.Section>
      </Modal>
    </BlockStack>
  )
}
