import { useState } from 'react'
import { BlockStack, Box, Button, InlineStack, Modal } from '@shopify/polaris'
import { MenuHorizontalIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { depositRowAction } from '@/features/deposits'
import {
  planConfirmationRowActions,
  type ConfirmationRowActionHandlers,
} from '../../../../domain/confirmationRowActions'
import {
  useConfirmationRowLink,
  type ConfirmationRowLink,
} from '../../../../domain/useConfirmationRowLink'
import type { VerificationItem } from '../../../../model/dashboard.model'

export type { ConfirmationRowActionHandlers }

/** The shared row actions, plus opening the row's details. */
export type EmbeddedRowActionHandlers = ConfirmationRowActionHandlers & {
  onOpenDetails: (row: VerificationItem) => void
}

interface RowActionItem {
  id: string
  content: string
  destructive?: boolean
  onAction: () => void
}

/**
 * Which actions a row offers, as the shared plan decides: one WhatsApp link
 * up front and the less common actions for the "more" sheet.
 */
function useConfirmationRowActions({
  row,
  orderLabel,
  canWrite,
  canRetry,
  handlers,
}: {
  row: VerificationItem
  orderLabel: string
  canWrite: boolean
  canRetry: boolean
  handlers: EmbeddedRowActionHandlers
}): {
  handle: boolean
  link: ConfirmationRowLink | null
  items: RowActionItem[]
} {
  const t = useTranslations('dashboard')
  const plan = planConfirmationRowActions(row, { canWrite, canRetry })
  const link = useConfirmationRowLink(row, orderLabel, plan.primary)

  const items: RowActionItem[] = []
  // An order held as a possible duplicate: what the merchant came for.
  const sendHeld = handlers.onSendHeld
  if (plan.canSendHeld && sendHeld) {
    items.push({
      id: 'send-held',
      content: t('duplicate.send'),
      onAction: () => sendHeld(row, orderLabel),
    })
  }
  // The step the merchant came for: their contact with the customer is done.
  const markDone = handlers.onMarkShippingDone
  if (plan.canMarkShippingDone && markDone) {
    items.push({
      id: 'mark-done',
      content: t('shipping.markDone'),
      onAction: () => markDone(row),
    })
  }
  items.push({
    id: 'details',
    content: t('table.actions.details'),
    onAction: () => handlers.onOpenDetails(row),
  })
  if (plan.canConfirm) {
    items.push({
      id: 'confirm',
      content: t('overview.needsAction.actions.manualConfirm'),
      onAction: () => handlers.onRequestConfirm(row, orderLabel),
    })
  }
  if (plan.canRetry) {
    items.push({
      id: 'retry',
      content: t('table.actions.retry'),
      onAction: () => handlers.onRetry(row),
    })
  }
  const toggle = plan.autoCancelToggle
  if (toggle) {
    items.push({
      id: 'auto-cancel',
      content: t(`confirmations.autoCancel.actions.${toggle}`),
      onAction: () => handlers.onToggleAutoCancel(row, toggle),
    })
  }
  // An order not sent yet: ask for a deposit, or keep it from being sent.
  const requestDeposit = handlers.onRequestDeposit
  if (plan.canRequestDeposit && requestDeposit) {
    items.push({
      id: 'request-deposit',
      content: t('risky.requestDeposit'),
      onAction: () => requestDeposit(row, orderLabel),
    })
  }
  const hold = handlers.onHold
  if (plan.canHold && hold) {
    items.push({
      id: 'hold',
      content: t('risky.hold'),
      onAction: () => hold(row, orderLabel),
    })
  }
  if (plan.canCancel) {
    items.push({
      id: 'cancel',
      content: t('table.actions.cancelOrder'),
      destructive: true,
      onAction: () => handlers.onRequestCancel(row, orderLabel),
    })
  }

  return { handle: plan.handle, link, items }
}

/**
 * In the table every action, the WhatsApp link included, sits in a small
 * sheet behind one labelled "more" button, so rows stay quiet. On a card only
 * the link sits up front; the sheet keeps the rest, Confirm included. Every
 * row has at least its details. Change requests open their details directly;
 * their contact tools are inside that modal.
 *
 * The sheet is a Modal, not a Popover: Polaris' popover keeps the window in
 * its props, and React's dev profiler walks it into the cross-origin Shopify
 * admin frame and throws a SecurityError inside the embedded app.
 */
export function ConfirmationRowActions({
  row,
  orderLabel,
  canWrite,
  canRetry,
  isActing,
  handlers,
  layout = 'inline',
}: {
  row: VerificationItem
  orderLabel: string
  canWrite: boolean
  canRetry: boolean
  isActing: boolean
  handlers: EmbeddedRowActionHandlers
  /**
   * `stacked` stretches the main link across a card; `card` is the phone
   * card's footer, where "…" is a bare icon.
   */
  layout?: 'inline' | 'stacked' | 'card'
}) {
  const t = useTranslations('dashboard')
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const { handle, link, items } = useConfirmationRowActions({
    row,
    orderLabel,
    canWrite,
    canRetry,
    handlers,
  })

  const isStacked = layout === 'stacked'
  const moreVariant = layout === 'card' ? 'tertiary' : undefined
  const showSheet = items.length > 0 || (!isStacked && link !== null)
  // In the table a deposit that needs the merchant gets its own button; a
  // phone card opens the same details with a tap.
  const depositAction =
    layout === 'inline' && canWrite && !row.optimistic
      ? depositRowAction(row)
      : null

  if (handle) {
    return (
      <Box paddingBlockStart={isStacked ? '100' : '0'}>
        <Button
          variant={moreVariant}
          icon={MenuHorizontalIcon}
          disabled={isActing}
          loading={isActing}
          accessibilityLabel={`${t('changeRequest.handle')}: ${orderLabel}`}
          onClick={() => handlers.onOpenDetails(row)}
        />
      </Box>
    )
  }

  return (
    <Box paddingBlockStart={isStacked ? '100' : '0'}>
      <InlineStack gap="200" wrap={false} blockAlign="center">
        {depositAction && (
          <Button
            variant={depositAction === 'review' ? 'primary' : undefined}
            disabled={isActing}
            accessibilityLabel={`${t(`confirmations.depositAction.${depositAction}`)}: ${orderLabel}`}
            onClick={() => handlers.onOpenDetails(row)}
          >
            {t(`confirmations.depositAction.${depositAction}`)}
          </Button>
        )}
        {isStacked && link && (
          <div className="min-w-0 flex-1">
            <Button
              url={link.url}
              target="_blank"
              fullWidth
              accessibilityLabel={link.accessibilityLabel}
            >
              {link.content}
            </Button>
          </div>
        )}
        {showSheet && (
          <>
            <Button
              variant={moreVariant}
              icon={MenuHorizontalIcon}
              disabled={isActing}
              loading={isActing}
              accessibilityLabel={t('confirmations.actions.more', {
                order: orderLabel,
              })}
              onClick={() => setIsSheetOpen(true)}
            />
            <Modal
              open={isSheetOpen}
              onClose={() => setIsSheetOpen(false)}
              title={t('confirmations.actions.menuTitle', {
                order: orderLabel,
              })}
              size="small"
              secondaryActions={[
                {
                  content: t('confirmations.actions.close'),
                  onAction: () => setIsSheetOpen(false),
                },
              ]}
            >
              <Modal.Section>
                <BlockStack gap="200">
                  {!isStacked && link && (
                    <Button
                      fullWidth
                      url={link.url}
                      target="_blank"
                      accessibilityLabel={link.accessibilityLabel}
                      onClick={() => setIsSheetOpen(false)}
                    >
                      {link.content}
                    </Button>
                  )}
                  {items.map((item) => (
                    <Button
                      key={item.id}
                      fullWidth
                      tone={item.destructive ? 'critical' : undefined}
                      onClick={() => {
                        setIsSheetOpen(false)
                        item.onAction()
                      }}
                    >
                      {item.content}
                    </Button>
                  ))}
                </BlockStack>
              </Modal.Section>
            </Modal>
          </>
        )}
      </InlineStack>
    </Box>
  )
}
