'use client'

import { MessageIndicator } from '@/features/dashboard/components/MessageControls'
import { History } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { cn } from '@/shared/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui'
import { cancellationMessageKey } from '@/features/dashboard/domain/cancellation'
import { useCustomerRecordView } from '@/features/dashboard/domain/useCustomerRecordView'
import { useAutoCancelDetail } from '@/features/dashboard/domain/useAutoCancelMarker'
import { getVerificationLifecycleSteps } from '@/features/dashboard/domain/verificationLifecycle'
import {
  formatOrderTitle,
  formatOrderTotal,
  formatTooltipDateTime,
  getLastUpdateAt,
  resolveRowDescriptionKey,
} from '@/features/dashboard/domain/verificationRow'
import { orderSourceLabelKey } from '@/features/dashboard/lib/orderDisplay'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'
import { ChangeRequestPanel } from './ChangeRequestPanel'
import { ShippingSection } from './ShippingSection'
import { StoreSyncSection } from './StoreSyncSection'
import { VerificationOrderDetails } from './VerificationOrderDetails'

/** The one action the sheet carries: asking the store again. */
export interface StoreSyncRetryProps {
  onOpenMessages?: (row: VerificationItem) => void
  /** Owner or admin: may settle an open change request. */
  canActOnChangeRequest?: boolean
  canRetrySync?: boolean
  retryingSyncId?: string | null
  onRetrySync?: (verification: VerificationItem) => void
}

/**
 * Everything recorded about one order, opened from the row's menu: who, how
 * much, each step of the conversation with its time, whether the store has
 * the result, and why cancelling is not offered when it is not. The row's own
 * actions live on the row; the sheet only offers retrying a store update.
 */
export function VerificationDetailsSheet({
  verification,
  timeZone,
  onClose,
  ...storeSync
}: {
  verification: VerificationItem | null
  timeZone: string
  onClose: () => void
} & StoreSyncRetryProps) {
  const t = useTranslations('dashboard')

  return (
    <Dialog
      open={verification !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      {verification && (
        <DialogContent
          closeLabel={t('table.actions.dismiss')}
          className="!inset-y-0 [inset-inline-end:0] !top-0 !left-auto !h-dvh !w-[calc(100vw-1.5rem)] !max-w-none !translate-x-0 !translate-y-0 !overflow-y-auto !rounded-none !border-y-0 !p-0 sm:!w-[min(100vw,520px)]"
        >
          <DetailsBody
            verification={verification}
            timeZone={timeZone}
            {...storeSync}
          />
        </DialogContent>
      )}
    </Dialog>
  )
}

function DetailsBody({
  verification,
  timeZone,
  onOpenMessages,
  canActOnChangeRequest = false,
  canRetrySync = false,
  retryingSyncId = null,
  onRetrySync,
}: {
  verification: VerificationItem
  timeZone: string
} & StoreSyncRetryProps) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const unavailableKey = cancellationMessageKey(verification)
  const sourceKey = orderSourceLabelKey(verification.platform)
  const customerRecord = useCustomerRecordView(verification.customer_history)
  const autoCancel = useAutoCancelDetail(verification, timeZone)
  const orderTitle = formatOrderTitle(
    verification,
    t('table.orderFallbackPrefix')
  )

  return (
    <>
      <DialogHeader className="border-border border-b px-5 py-5 pe-14">
        <DialogTitle className="text-xl">
          <bdi dir="ltr">{orderTitle}</bdi>
        </DialogTitle>
        <DialogDescription className="sr-only">
          {verification.change_request
            ? t('changeRequest.detailsDescription')
            : t(resolveRowDescriptionKey(verification))}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6 p-5">
        {verification.change_request && (
          <ChangeRequestPanel
            verificationId={verification.id}
            orderLabel={orderTitle}
            summary={verification.change_request}
            phone={verification.customer_phone}
            timeZone={timeZone}
            canAct={canActOnChangeRequest}
          />
        )}
        <div className="bg-muted grid grid-cols-2 gap-4 rounded-xl p-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">
              {t('table.headings.customer')}
            </p>
            <p className="text-foreground mt-1 font-semibold">
              {verification.customer_name || t('table.unknownCustomer')}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              <bdi dir="ltr">
                {verification.customer_phone || t('table.noPhone')}
              </bdi>
            </p>
            <MessageIndicator
              details
              row={verification}
              onOpen={onOpenMessages}
            />
          </div>
          <div>
            <p className="text-muted-foreground text-xs">
              {t('table.headings.total')}
            </p>
            <p className="text-foreground mt-1 font-semibold">
              <bdi dir="ltr">{formatOrderTotal(verification, locale)}</bdi>
            </p>
          </div>
        </div>

        <ShippingSection
          verification={verification}
          timeZone={timeZone}
          canAct={canActOnChangeRequest}
        />

        <VerificationOrderDetails verification={verification} />

        {customerRecord && (
          <div
            className={cn(
              'rounded-xl border px-4 py-3 text-sm',
              customerRecord.kind === 'risk'
                ? 'border-warning-border bg-warning-subtle text-warning-subtle-foreground'
                : 'border-border text-foreground'
            )}
          >
            <p className="text-xs opacity-80">
              {t('confirmations.customer.heading')}
            </p>
            <p className="mt-1 font-semibold">{customerRecord.label}</p>
            {customerRecord.kind !== 'new' && (
              <p className="mt-0.5 text-xs opacity-80">
                {customerRecord.summary}
              </p>
            )}
          </div>
        )}

        <section aria-labelledby="verification-history-title">
          <h3
            id="verification-history-title"
            className="text-foreground flex items-center gap-2 font-semibold"
          >
            <History aria-hidden="true" className="size-4" />
            {t('table.lifecycle.label')}
          </h3>
          <ol className="mt-3 space-y-3">
            {getVerificationLifecycleSteps(verification).map((step) => {
              const stateKey = step.completedByOutcome
                ? `table.lifecycle.completedBy.${step.completedByOutcome}`
                : step.recorded
                  ? 'table.lifecycle.recorded'
                  : 'table.lifecycle.unrecorded'
              return (
                <li key={step.id} className="flex items-start gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-1.5 size-2.5 shrink-0 rounded-full border',
                      step.recorded
                        ? 'bg-primary border-primary'
                        : 'border-input bg-card'
                    )}
                  />
                  <div>
                    <p className="text-foreground font-medium">
                      {t(`table.lifecycle.${step.label}`)}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {t(stateKey)}
                      {step.timestamp
                        ? ` · ${formatTooltipDateTime(
                            step.timestamp,
                            locale,
                            timeZone
                          )}`
                        : ''}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        <StoreSyncSection
          verification={verification}
          timeZone={timeZone}
          canRetry={canRetrySync}
          isRetrying={retryingSyncId === verification.id}
          onRetry={onRetrySync}
        />

        <dl className="divide-border border-border divide-y rounded-xl border px-4 text-sm">
          {sourceKey && (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{t('table.source')}</dt>
              <dd className="text-foreground text-end font-medium">
                {t(sourceKey)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">
              {t('table.headings.followUp')}
            </dt>
            <dd className="text-foreground text-end font-medium">
              {verification.follow_up_sent_at
                ? `${t('table.followUp.sent')} · ${formatTooltipDateTime(
                    verification.follow_up_sent_at,
                    locale,
                    timeZone
                  )}`
                : t('table.followUp.notSent')}
            </dd>
          </div>
          {autoCancel && (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">
                {t('confirmations.autoCancel.detail.label')}
              </dt>
              <dd className="text-foreground text-end font-medium">
                {autoCancel}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">
              {t('confirmations.headings.orderTime')}
            </dt>
            <dd className="text-foreground text-end font-medium">
              {formatTooltipDateTime(verification.created_at, locale, timeZone)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">
              {t('confirmations.headings.updated')}
            </dt>
            <dd className="text-foreground text-end font-medium">
              {formatTooltipDateTime(
                getLastUpdateAt(verification),
                locale,
                timeZone
              )}
            </dd>
          </div>
          <div className="py-3">
            <dt className="text-muted-foreground">{t('table.technicalId')}</dt>
            <dd className="text-foreground/80 mt-1 font-mono text-xs break-all">
              {verification.order_id}
            </dd>
          </div>
        </dl>

        {unavailableKey && (
          <p className="text-muted-foreground text-xs leading-5">
            {t(`table.actions.${unavailableKey}`)}
          </p>
        )}
      </div>
    </>
  )
}
