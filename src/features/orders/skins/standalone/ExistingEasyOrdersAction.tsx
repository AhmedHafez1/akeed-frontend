'use client'

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { ApiError } from '@/shared/lib/http'
import { getFormatLocale, type SupportedLocale } from '@/shared/lib/locale'
import { queryKeys } from '@/shared/query/keys'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
} from '@/shared/ui'
import {
  previewExistingEasyOrders,
  sendExistingEasyOrders,
  type ExistingEasyOrdersPreview,
  type ExistingEasyOrdersSend,
} from '../../api/existingEasyOrdersApi'

function normalizeOrderNumber(value: string) {
  return value
    .trim()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16))
}

export function ExistingEasyOrdersAction({
  variant = 'topbar',
  emphasis = 'primary',
}: {
  variant?: 'topbar' | 'tile'
  emphasis?: 'primary' | 'secondary'
}) {
  const t = useTranslations('existingEasyOrders')
  return (
    <DialogTrigger asChild>
      <Button
        variant={emphasis === 'secondary' ? 'outline' : 'default'}
        className={
          variant === 'tile'
            ? 'w-full sm:w-auto'
            : 'min-h-11 max-w-44 px-2 text-xs whitespace-normal sm:max-w-none sm:px-3.5 sm:text-sm'
        }
      >
        {t('title')}
      </Button>
    </DialogTrigger>
  )
}

/** Keep the dialog open when a first webhook replaces the first-order card. */
export function ExistingEasyOrdersDialog({
  children,
}: {
  children: ReactNode
}) {
  const t = useTranslations('existingEasyOrders')
  const status = useTranslations('dashboard.verificationStatus')
  const locale = useLocale() as SupportedLocale
  const queryClient = useQueryClient()
  const operation = useRef(0)
  const sending = useRef(false)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [preview, setPreview] = useState<ExistingEasyOrdersPreview | null>(null)
  const [outcome, setOutcome] = useState<ExistingEasyOrdersSend | null>(null)
  const [pending, setPending] = useState<'preview' | 'send' | null>(null)
  const [error, setError] = useState<
    'invalid' | 'missing' | 'lookupFailed' | 'sendFailed' | null
  >(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dismissRef = useRef<HTMLButtonElement>(null)
  const orderNumberId = useId()

  useEffect(() => {
    if (outcome) dismissRef.current?.focus()
  }, [outcome])

  function resetResult() {
    operation.current++
    setPreview(null)
    setOutcome(null)
    setPending(null)
    setError(null)
  }

  function changeOpen(next: boolean) {
    if (sending.current) return
    setOpen(next)
    if (!next) {
      setInput('')
      resetResult()
    }
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || sending.current) return
    resetResult()
    const number = normalizeOrderNumber(input)
    if (!/^\d{1,15}$/.test(number) || Number(number) === 0) {
      setError('invalid')
      inputRef.current?.focus()
      return
    }
    const lookupId = operation.current
    setPending('preview')
    try {
      const result = await previewExistingEasyOrders(number)
      if (operation.current === lookupId) setPreview(result)
    } catch (cause) {
      if (operation.current === lookupId) {
        setError(
          cause instanceof ApiError && cause.status === 404
            ? 'missing'
            : 'lookupFailed'
        )
      }
    } finally {
      if (operation.current === lookupId) setPending(null)
    }
  }

  async function send() {
    if (sending.current || !preview?.canSend || outcome) return
    sending.current = true
    setPending('send')
    setError(null)
    try {
      const result = await sendExistingEasyOrders(preview.externalOrderId)
      setOutcome(result)
      if (result.status === 'accepted' || result.status === 'existing') {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.verifications.all,
        })
        void queryClient.invalidateQueries({ queryKey: queryKeys.billing.all })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.onboarding.state(),
        })
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setPreview(null)
        setError('missing')
      } else {
        setError('sendFailed')
      }
    } finally {
      sending.current = false
      setPending(null)
    }
  }

  const verification =
    outcome?.status === 'accepted' || outcome?.status === 'existing'
      ? outcome
      : preview?.existing
  const sourceStatus =
    outcome?.status === 'ineligible'
      ? outcome.sourceStatus
      : preview?.sourceStatus
  const labelForStatus = (value: string | undefined) =>
    value && status.has(value) ? status(value) : value || '—'
  const total =
    preview?.total && preview.currency
      ? new Intl.NumberFormat(getFormatLocale(locale), {
          style: 'currency',
          currency: preview.currency,
        }).format(Number(preview.total))
      : '—'
  const canSend = preview?.canSend && !outcome
  const busySending = pending === 'send'

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {children}
      <DialogContent
        className="bg-card rounded-panel max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto p-4 sm:max-w-[540px] sm:p-6"
        closeLabel={t('close')}
        closeDisabled={busySending}
        onEscapeKeyDown={(event) => {
          if (busySending) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (busySending) event.preventDefault()
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogHeader className="pe-8 text-start">
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={lookup} className="space-y-1">
          <label htmlFor={orderNumberId} className="text-sm font-semibold">
            {t('number')}
          </label>
          <div className="flex items-stretch gap-2">
            <Input
              ref={inputRef}
              id={orderNumberId}
              inputMode="numeric"
              autoComplete="off"
              placeholder="10482"
              required
              aria-invalid={error === 'invalid' || error === 'missing'}
              aria-describedby={error ? `${orderNumberId}-feedback` : undefined}
              disabled={busySending}
              value={input}
              onChange={(event) => {
                setInput(event.target.value)
                resetResult()
              }}
              className="min-h-11 min-w-0"
            />
            <Button
              type="submit"
              variant="outline"
              className="min-h-11"
              disabled={pending !== null}
            >
              {t('preview')}
            </Button>
          </div>
        </form>
        <div
          aria-live="polite"
          id={`${orderNumberId}-feedback`}
          className="empty:hidden"
        >
          {error && <p className="text-destructive text-sm">{t(error)}</p>}
          {pending === 'preview' && (
            <p className="text-muted-foreground text-sm">{t('lookingUp')}</p>
          )}
          {preview && (
            <div className="space-y-3">
              <section className="border-border bg-surface-sunken rounded-card border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">
                    {t('order')} <bdi>#{preview.number}</bdi>
                  </h3>
                  <span className="bg-warning-subtle text-warning-subtle-foreground rounded-full px-2.5 py-1 text-sm font-semibold">
                    {labelForStatus(sourceStatus)}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  {[
                    [t('customer'), preview.customerName],
                    [
                      t('phone'),
                      preview.phoneLastFour
                        ? `•••• ${preview.phoneLastFour}`
                        : '—',
                    ],
                    [t('total'), total],
                    [
                      t('payment'),
                      preview.paymentMethod === 'cod'
                        ? t('cod')
                        : preview.paymentMethod || '—',
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-semibold break-words">
                        <bdi>{value}</bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
              {verification ? (
                <div className="bg-primary-subtle text-primary-subtle-foreground rounded-control p-3 text-sm">
                  <p className="font-semibold">
                    {t('verification', {
                      status:
                        verification.verificationStatus === 'recorded'
                          ? t('recorded')
                          : labelForStatus(verification.verificationStatus),
                    })}
                  </p>
                  {outcome?.status !== 'accepted' && (
                    <p>{t('alreadyTracked')}</p>
                  )}
                </div>
              ) : !canSend ? (
                <p className="bg-warning-subtle text-warning-subtle-foreground rounded-control p-3 text-sm">
                  {t(
                    outcome?.status === 'unavailable' ||
                      (sourceStatus === 'pending' &&
                        preview.paymentMethod === 'cod')
                      ? 'sendFailed'
                      : 'ineligible'
                  )}
                </p>
              ) : null}
            </div>
          )}
        </div>
        {preview && (
          <DialogFooter className="border-border flex-row flex-wrap justify-end border-t pt-4">
            <Button
              type="button"
              variant="outline"
              ref={dismissRef}
              className="min-h-11"
              disabled={busySending}
              onClick={() => changeOpen(false)}
            >
              {t(canSend ? 'cancel' : 'close')}
            </Button>
            {canSend && (
              <Button
                type="button"
                className="min-h-11"
                disabled={busySending}
                onClick={() => void send()}
              >
                {t(busySending ? 'submitting' : 'send')}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
