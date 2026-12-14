import { MessageIndicator } from '@/features/dashboard/components/MessageControls'
import {
  Badge,
  BlockStack,
  Box,
  InlineGrid,
  InlineStack,
  Modal,
  Text,
} from '@shopify/polaris'
import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { useEmbeddedDepositModal } from '@/features/deposits'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { useCustomerRecordView } from '../../../../domain/useCustomerRecordView'
import { useAutoCancelDetail } from '../../../../domain/useAutoCancelMarker'
import { getVerificationLifecycleSteps } from '../../../../domain/verificationLifecycle'
import {
  formatOrderTitle,
  formatOrderTotal,
  formatTooltipDateTime,
  getLastUpdateAt,
  resolveRowDescriptionKey,
} from '../../../../domain/verificationRow'
import type { VerificationItem } from '../../../../model/dashboard.model'
import { resolveRowStatus } from '../../../../domain/confirmationRowStatus'
import { BADGE_TONES } from './confirmationRowView'
import { ConfirmationOrderDetails } from './ConfirmationOrderDetails'
import { EmbeddedChangeRequestPanel } from './EmbeddedChangeRequestPanel'
import { EmbeddedShippingSection } from './EmbeddedShippingSection'
import { ShopifyCancellationResult } from './ShopifyCancellationResult'

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <BlockStack gap="050">
      <Text as="span" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text as="span" variant="bodyMd" fontWeight="semibold">
        <bdi>{children}</bdi>
      </Text>
    </BlockStack>
  )
}

function DetailsBody({
  verification,
  timeZone,
  canAct,
  onOpenMessages,
  deposit,
}: {
  onOpenMessages?: (row: VerificationItem) => void
  verification: VerificationItem
  timeZone: string
  canAct: boolean
  /** The deposit part, in place of the one-line description. */
  deposit?: ReactNode
}) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const customerRecord = useCustomerRecordView(verification.customer_history)
  const autoCancel = useAutoCancelDetail(verification, timeZone)
  const time = (iso: string | null | undefined) =>
    formatTooltipDateTime(iso ?? null, locale, timeZone)

  return (
    <BlockStack gap="400">
      {deposit ? (
        deposit
      ) : verification.change_request ? (
        <EmbeddedChangeRequestPanel
          verificationId={verification.id}
          orderLabel={formatOrderTitle(
            verification,
            t('table.orderFallbackPrefix')
          )}
          summary={verification.change_request}
          phone={verification.customer_phone}
          timeZone={timeZone}
          canAct={canAct}
        />
      ) : (
        <Text as="p" variant="bodyMd" tone="subdued">
          {t(resolveRowDescriptionKey(verification))}
        </Text>
      )}

      <InlineGrid columns={2} gap="400">
        <BlockStack gap="050">
          <Fact label={t('table.headings.customer')}>
            {verification.customer_name || t('table.unknownCustomer')}
          </Fact>
          <Text as="span" variant="bodySm" tone="subdued">
            <bdi dir="ltr">
              {verification.customer_phone || t('table.noPhone')}
            </bdi>
          </Text>
          <MessageIndicator
            details
            row={verification}
            onOpen={onOpenMessages}
          />
        </BlockStack>
        <Fact label={t('table.headings.total')}>
          {formatOrderTotal(verification, locale)}
        </Fact>
      </InlineGrid>

      <EmbeddedShippingSection
        verification={verification}
        timeZone={timeZone}
        canAct={canAct}
      />

      <ConfirmationOrderDetails verification={verification} />

      {customerRecord && (
        <Box
          padding="300"
          borderRadius="200"
          background={
            customerRecord.kind === 'risk'
              ? 'bg-surface-warning'
              : 'bg-surface-secondary'
          }
        >
          <BlockStack gap="100">
            <Text as="span" variant="bodySm" tone="subdued">
              {t('confirmations.customer.heading')}
            </Text>
            <Text as="span" variant="bodyMd" fontWeight="semibold">
              {customerRecord.label}
            </Text>
            {customerRecord.kind !== 'new' && (
              <Text as="span" variant="bodySm" tone="subdued">
                {customerRecord.summary}
              </Text>
            )}
          </BlockStack>
        </Box>
      )}

      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t('table.lifecycle.label')}
        </Text>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {getVerificationLifecycleSteps(verification).map((step) => {
            const stateKey = step.completedByOutcome
              ? `table.lifecycle.completedBy.${step.completedByOutcome}`
              : step.recorded
                ? 'table.lifecycle.recorded'
                : 'table.lifecycle.unrecorded'
            return (
              <li key={step.id}>
                <InlineStack gap="200" blockAlign="center">
                  <Badge tone={step.recorded ? 'success' : undefined}>
                    {t(`table.lifecycle.${step.label}`)}
                  </Badge>
                  <Text as="span" variant="bodySm" tone="subdued">
                    {t(stateKey)}
                    {step.timestamp ? ` · ${time(step.timestamp)}` : ''}
                  </Text>
                </InlineStack>
              </li>
            )
          })}
        </ul>
      </BlockStack>

      <InlineGrid columns={{ xs: 1, sm: 3 }} gap="400">
        <Fact label={t('table.headings.followUp')}>
          {verification.follow_up_sent_at
            ? `${t('table.followUp.sent')} · ${time(verification.follow_up_sent_at)}`
            : t('table.followUp.notSent')}
        </Fact>
        <Fact label={t('confirmations.headings.orderTime')}>
          {time(verification.created_at)}
        </Fact>
        <Fact label={t('confirmations.headings.updated')}>
          {time(getLastUpdateAt(verification))}
        </Fact>
      </InlineGrid>

      <ShopifyCancellationResult verification={verification} detailed />

      {autoCancel && (
        <Fact label={t('confirmations.autoCancel.detail.label')}>
          {autoCancel}
        </Fact>
      )}
    </BlockStack>
  )
}

/**
 * Everything recorded about one order: who, how much, the customer's track
 * record, and each step of the conversation with its time. Read-only; the
 * row's actions stay on the row.
 */
export function ConfirmationDetailsModal({
  verification,
  timeZone,
  onOpenMessages,
  onClose,
  canAct = false,
}: {
  onOpenMessages?: (row: VerificationItem) => void
  verification: VerificationItem | null
  timeZone: string
  onClose: () => void
  /** Owner or admin: may settle an open change request. */
  canAct?: boolean
}) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const orderLabel = verification
    ? formatOrderTitle(verification, t('table.orderFallbackPrefix'))
    : ''
  const totalUnits = Number(verification?.total_price)
  const deposit = useEmbeddedDepositModal(
    verification
      ? {
          verificationId: verification.id,
          orderLabel,
          orderTotalMinor: Number.isFinite(totalUnits)
            ? Math.round(totalUnits * 100)
            : null,
          canceled: verification.status === 'canceled',
          canWrite: canAct,
          formatTime: (iso) =>
            formatTooltipDateTime(iso ?? null, locale, timeZone),
        }
      : null,
    Boolean(verification?.deposit)
  )
  const close = { content: t('confirmations.actions.close'), onAction: onClose }
  // A deposit order wears its status beside the number, as in the list.
  const status =
    verification && deposit.active && !deposit.title
      ? resolveRowStatus(
          { ...verification, deposit: deposit.deposit ?? verification.deposit },
          { showStoreCancellation: true }
        )
      : null
  const title = status ? (
    <InlineStack gap="200" blockAlign="center">
      <span>{orderLabel}</span>
      <Badge tone={status.embeddedTone ?? BADGE_TONES[status.kind]}>
        {t(`confirmations.status.${status.badge}`)}
      </Badge>
    </InlineStack>
  ) : (
    (deposit.title ?? orderLabel)
  )
  return (
    <Modal
      open={verification !== null}
      onClose={onClose}
      title={title}
      primaryAction={deposit.active ? deposit.primaryAction : undefined}
      secondaryActions={
        deposit.exclusive
          ? deposit.secondaryActions
          : [...(deposit.secondaryActions ?? []), close]
      }
      footer={deposit.exclusive ? undefined : deposit.footer}
    >
      {verification && (
        <Modal.Section>
          {deposit.exclusive ? (
            deposit.body
          ) : (
            <DetailsBody
              onOpenMessages={onOpenMessages}
              verification={verification}
              timeZone={timeZone}
              canAct={canAct}
              deposit={deposit.active ? deposit.body : undefined}
            />
          )}
        </Modal.Section>
      )}
    </Modal>
  )
}
