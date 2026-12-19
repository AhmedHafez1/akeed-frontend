'use client'

import Link from 'next/link'
import {
  Banknote,
  Check,
  CheckCircle2,
  Ellipsis,
  List,
  Loader2,
  MessageCircle,
  PackageX,
  Send,
  XCircle,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/shared/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  akButton,
  notify,
} from '@/shared/ui'
import { useShippingResolve } from '@/features/dashboard/domain/useShippingResolve'
import { useHeldOrderRelease } from '@/features/dashboard/domain/useHeldOrderRelease'
import { useRiskyOrderActions } from '@/features/dashboard/domain/useRiskyOrderActions'
import type { NeedsActionRowModel } from '@/features/dashboard/domain/needsActionRow'
import type { ManualConfirmationTarget } from '@/features/dashboard/domain/useManualConfirmation'
import { ContactMenuItems } from '../confirmations/ContactMenuItems'

/** A delivery request or an unreached customer: "Mark done", then contact. */
function ShippingRowActions({
  shipping,
  target,
  whatsappLabel,
  inline,
  listHref,
}: {
  shipping: NonNullable<NeedsActionRowModel['shipping']>
  target: ManualConfirmationTarget
  whatsappLabel: string
  inline: boolean
  listHref: string
}) {
  const tRow = useTranslations('dashboard.standalone.needsAction')
  const tShipping = useTranslations('dashboard.shipping')
  const { resolve, pendingId } = useShippingResolve({
    onDone: (message) => notify.success({ message, id: 'shipping-resolve' }),
    onError: (message) => notify.error({ message, id: 'shipping-resolve' }),
  })
  const { contact, canResolve } = shipping
  const isResolving = pendingId === target.verificationId
  return (
    <div className={cn('flex items-center gap-2', inline && 'justify-end')}>
      {canResolve && (
        <button
          type="button"
          disabled={isResolving}
          onClick={() => void resolve(target.verificationId)}
          // The table's action column fits an icon; the card has room for words.
          aria-label={inline ? tShipping('markDone') : undefined}
          title={inline ? tShipping('markDone') : undefined}
          className={cn(
            akButton({
              variant: 'tinted',
              size: inline ? 'iconTable' : 'md',
            }),
            !inline && 'min-w-0 flex-1'
          )}
        >
          {isResolving ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <Check aria-hidden="true" strokeWidth={2.5} />
          )}
          {!inline && tShipping('markDone')}
        </button>
      )}
      {!inline && contact && (
        <a
          href={contact.whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={whatsappLabel}
          className={akButton({ variant: 'secondary', size: 'iconMd' })}
        >
          <MessageCircle aria-hidden="true" />
        </a>
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={tRow('more', { order: target.orderLabel })}
            className={akButton({
              variant: inline ? 'ghost' : 'secondary',
              size: inline ? 'iconTable' : 'iconMd',
            })}
          >
            <Ellipsis aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <ContactMenuItems contact={contact} />
          <DropdownMenuItem asChild>
            <Link href={listHref}>
              <List aria-hidden="true" className="size-4" />
              {tRow('viewInList')}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * A possible duplicate: "Send confirmation" up front on a card, then the
 * earlier order and "Cancel order" behind "…".
 */
function DuplicateRowActions({
  duplicate,
  target,
  inline,
  earlierHref,
  cancelable,
  onRequestCancel,
}: {
  duplicate: NonNullable<NeedsActionRowModel['duplicate']>
  target: ManualConfirmationTarget
  inline: boolean
  earlierHref: string | null
  cancelable: boolean
  onRequestCancel: (target: ManualConfirmationTarget) => void
}) {
  const tRow = useTranslations('dashboard.standalone.needsAction')
  const tDuplicate = useTranslations('dashboard.duplicate')
  const tRisky = useTranslations('dashboard.risky')
  const { release, pendingId } = useHeldOrderRelease({
    onDone: (message) => notify.success({ message, id: 'duplicate-release' }),
    onError: (message) => notify.error({ message, id: 'duplicate-release' }),
  })
  const riskyActions = useRiskyOrderActions({
    onDone: (message) => notify.success({ message, id: 'duplicate-release' }),
    onError: (message) => notify.error({ message, id: 'duplicate-release' }),
  })
  const isSending =
    pendingId === target.verificationId ||
    riskyActions.pendingId === target.verificationId
  const send = () => void release(target)
  const requestDeposit = () =>
    void riskyActions.requestDeposit({ ...target, onHold: true })
  return (
    <div className={cn('flex items-center gap-2', inline && 'justify-end')}>
      {!inline && duplicate.canSend && (
        <button
          type="button"
          disabled={isSending}
          onClick={send}
          className={cn(
            akButton({ variant: 'tinted', size: 'md' }),
            'min-w-0 flex-1'
          )}
        >
          {isSending && <Loader2 aria-hidden="true" className="animate-spin" />}
          <span className="truncate">{tDuplicate('send')}</span>
        </button>
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={tRow('more', { order: target.orderLabel })}
            aria-busy={isSending || undefined}
            className={akButton({
              variant: inline ? 'ghost' : 'secondary',
              size: inline ? 'iconTable' : 'iconMd',
            })}
          >
            <Ellipsis aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {inline && duplicate.canSend && (
            <DropdownMenuItem disabled={isSending} onSelect={send}>
              <Send aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              {tDuplicate('send')}
            </DropdownMenuItem>
          )}
          {duplicate.canRequestDeposit && (
            <DropdownMenuItem disabled={isSending} onSelect={requestDeposit}>
              <Banknote aria-hidden="true" className="size-4" />
              {tRisky('requestDeposit')}
            </DropdownMenuItem>
          )}
          {earlierHref && duplicate.earlierLabel && (
            <DropdownMenuItem asChild>
              <Link href={earlierHref}>
                <List aria-hidden="true" className="size-4" />
                {tDuplicate('viewEarlier', { order: duplicate.earlierLabel })}
              </Link>
            </DropdownMenuItem>
          )}
          {cancelable && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                destructive
                onSelect={() => onRequestCancel(target)}
              >
                <XCircle aria-hidden="true" className="size-4" />
                {tRow('cancel')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * A needs-action row's actions, laid out like the confirmations table's: in
 * the table every action sits behind one labelled "more" menu; on a card
 * Confirm and WhatsApp sit up front at 40px and the menu keeps the rest.
 */
export function NeedsActionRowActions({
  row,
  target,
  customerLabel,
  listHref,
  handleHref,
  onRequestConfirm,
  onRequestCancel,
  earlierHref = null,
  layout = 'inline',
}: {
  row: NeedsActionRowModel
  target: ManualConfirmationTarget
  customerLabel: string
  listHref: string
  /** Opens the order's change request; used only for such a row. */
  handleHref: string
  /** Opens the earlier order of a possible duplicate; null without one. */
  earlierHref?: string | null
  onRequestConfirm: (target: ManualConfirmationTarget) => void
  onRequestCancel: (target: ManualConfirmationTarget) => void
  layout?: 'inline' | 'stacked'
}) {
  const t = useTranslations('dashboard')
  const tRow = useTranslations('dashboard.standalone.needsAction')
  const inline = layout === 'inline'
  const whatsappLabel = t('overview.needsAction.actions.whatsappLabel', {
    customer: customerLabel,
  })
  const confirmLabel = t('overview.needsAction.actions.manualConfirmLabel', {
    order: target.orderLabel,
  })
  const tChange = useTranslations('dashboard.changeRequest')

  if (row.shipping) {
    return (
      <ShippingRowActions
        shipping={row.shipping}
        target={target}
        whatsappLabel={whatsappLabel}
        inline={inline}
        listHref={listHref}
      />
    )
  }

  if (row.duplicate) {
    return (
      <DuplicateRowActions
        duplicate={row.duplicate}
        target={target}
        inline={inline}
        earlierHref={earlierHref}
        cancelable={row.cancelable}
        onRequestCancel={onRequestCancel}
      />
    )
  }

  if (row.changeRequest) {
    const { contact } = row.changeRequest
    return (
      <div className={cn('flex items-center gap-2', inline && 'justify-end')}>
        {!inline && (
          <Link
            href={handleHref}
            className={cn(
              akButton({ variant: 'tinted', size: 'md' }),
              'min-w-0 flex-1'
            )}
          >
            {tChange('handle')}
          </Link>
        )}
        {!inline && contact && (
          <a
            href={contact.whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={whatsappLabel}
            className={akButton({ variant: 'secondary', size: 'iconMd' })}
          >
            <MessageCircle aria-hidden="true" />
          </a>
        )}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={tRow('more', { order: target.orderLabel })}
              className={akButton({
                variant: inline ? 'ghost' : 'secondary',
                size: inline ? 'iconTable' : 'iconMd',
              })}
            >
              <Ellipsis aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={handleHref} className="font-semibold">
                <PackageX aria-hidden="true" className="size-4" />
                {tChange('handle')}
              </Link>
            </DropdownMenuItem>
            <ContactMenuItems contact={contact} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-2', inline && 'justify-end')}>
      {!inline && row.confirmable && (
        <button
          type="button"
          aria-label={confirmLabel}
          onClick={() => onRequestConfirm(target)}
          className={cn(
            akButton({ variant: 'tinted', size: 'md' }),
            'min-w-0 flex-1'
          )}
        >
          <Check aria-hidden="true" strokeWidth={2.5} />
          {tRow('confirm')}
        </button>
      )}
      {!inline && row.chatUrl && (
        <a
          href={row.chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={whatsappLabel}
          className={cn(
            akButton({ variant: 'secondary', size: 'md' }),
            'min-w-0 flex-1'
          )}
        >
          <MessageCircle aria-hidden="true" />
          <span className="truncate">
            {t('overview.needsAction.actions.whatsapp')}
          </span>
        </a>
      )}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={tRow('more', { order: target.orderLabel })}
            className={akButton({
              variant: inline ? 'ghost' : 'secondary',
              size: inline ? 'iconTable' : 'iconMd',
            })}
          >
            <Ellipsis aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {inline && row.chatUrl && (
            <DropdownMenuItem asChild>
              <a
                href={row.chatUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={whatsappLabel}
              >
                <MessageCircle aria-hidden="true" className="size-4" />
                {t('overview.needsAction.actions.whatsapp')}
              </a>
            </DropdownMenuItem>
          )}
          {inline && row.confirmable && (
            <DropdownMenuItem onSelect={() => onRequestConfirm(target)}>
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {tRow('confirm')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href={listHref}>
              <List aria-hidden="true" className="size-4" />
              {tRow('viewInList')}
            </Link>
          </DropdownMenuItem>
          {row.cancelable && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                destructive
                onSelect={() => onRequestCancel(target)}
              >
                <XCircle aria-hidden="true" className="size-4" />
                {tRow('cancel')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
