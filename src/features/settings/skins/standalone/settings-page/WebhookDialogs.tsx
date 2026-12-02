'use client'

import { AlertTriangle, Check, Copy, Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useCopyToClipboard } from '@/features/settings/domain/useCopyToClipboard'
import { createLogger } from '@/shared/lib/logger'
import { cn } from '@/shared/lib/utils'
import {
  akButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  notify,
} from '@/shared/ui'

const logger = createLogger('Settings')

/**
 * Shows a new signing secret once. It lives only in the parent's state and is
 * dropped on Done; a stray click or Escape must not throw it away.
 */
export function WebhookSecretDialog({
  secret,
  onDone,
}: {
  /** null keeps the dialog closed. */
  secret: string | null
  onDone: () => void
}) {
  const t = useTranslations('settings.standalone.page.webhooks.secretDialog')
  const { copied, copy, reset } = useCopyToClipboard((caught) => {
    logger.error('Failed to copy the webhook signing secret', caught)
    notify.error({ message: t('copyError') })
  })
  const done = () => {
    reset()
    onDone()
  }

  return (
    <Dialog open={secret !== null} onOpenChange={(open) => !open && done()}>
      <DialogContent
        closeLabel={t('done')}
        className="border-border bg-card rounded-[18px] p-5 sm:max-w-lg sm:p-7"
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        <DialogHeader className="text-start">
          <DialogTitle className="text-ink leading-snug tracking-normal">
            {t('title')}
          </DialogTitle>
          <DialogDescription className="sr-only">{t('once')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <p
            role="alert"
            className="border-ak-warning-line bg-ak-warning-soft text-ak-warning text-ak-caption rounded-ak-card flex items-start gap-2.5 border px-3.5 py-3"
          >
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{t('once')}</span>
          </p>
          <div className="border-line bg-surface-sunken rounded-ak-control flex items-center gap-2 border p-2 ps-3">
            <code
              dir="ltr"
              aria-label={t('secretLabel')}
              className="text-ink text-ak-caption min-w-0 flex-1 font-mono break-all select-all"
            >
              {secret}
            </code>
            <button
              type="button"
              onClick={() => secret && void copy(secret)}
              className={akButton({ variant: 'secondary', size: 'table' })}
            >
              {copied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
            </button>
          </div>
        </div>
        <DialogFooter>
          <button
            type="button"
            onClick={done}
            className={akButton({ variant: 'primary' })}
          >
            {t('done')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Asks before rotating the secret or removing the webhook. */
export function WebhookConfirmDialog({
  kind,
  isWorking,
  error,
  onConfirm,
  onDismiss,
}: {
  /** null keeps the dialog closed. */
  kind: 'rotate' | 'remove' | null
  isWorking: boolean
  /** Already translated. */
  error: string | null
  onConfirm: () => void
  onDismiss: () => void
}) {
  const t = useTranslations('settings.standalone.page.webhooks')
  const copyKey = kind === 'remove' ? 'removeDialog' : 'rotateDialog'

  return (
    <Dialog
      open={kind !== null}
      onOpenChange={(open) => !open && !isWorking && onDismiss()}
    >
      <DialogContent
        closeLabel={t(`${copyKey}.cancel`)}
        closeDisabled={isWorking}
        className="border-border bg-card rounded-[18px] p-5 sm:max-w-md sm:p-7"
      >
        <DialogHeader className="text-start">
          <DialogTitle className="text-ink leading-snug tracking-normal">
            {t(`${copyKey}.title`)}
          </DialogTitle>
          <DialogDescription className="text-ink-muted">
            {t(`${copyKey}.body`)}
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-ak-caption text-ak-danger">
            {error}
          </p>
        )}
        <DialogFooter>
          <button
            type="button"
            onClick={onDismiss}
            disabled={isWorking}
            className={akButton({ variant: 'secondary' })}
          >
            {t(`${copyKey}.cancel`)}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isWorking}
            aria-busy={isWorking}
            className={cn(
              akButton({ variant: 'primary' }),
              kind === 'remove' &&
                'bg-destructive text-destructive-foreground hover:bg-destructive/90'
            )}
          >
            {isWorking && (
              <Loader2
                aria-hidden="true"
                className="motion-safe:animate-spin"
              />
            )}
            {t(`${copyKey}.confirm`)}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
