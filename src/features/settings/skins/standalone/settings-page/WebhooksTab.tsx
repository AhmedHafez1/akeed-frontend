'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Loader2,
  RefreshCw,
  Send,
  Webhook,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import {
  OUTBOUND_WEBHOOK_EVENTS,
  outboundWebhookDeliveriesOptions,
  outboundWebhookOptions,
  useRemoveOutboundWebhookMutation,
  useRotateOutboundWebhookSecretMutation,
  useSaveOutboundWebhookMutation,
  useTestOutboundWebhookMutation,
  type OutboundWebhookConfig,
  type OutboundWebhookDelivery,
  type OutboundWebhookEvent,
  type OutboundWebhookTestResult,
} from '@/features/settings/api/outboundWebhooksApi'
import {
  outboundWebhookErrorKey,
  URL_ERROR_KEYS,
  type OutboundWebhookErrorKey,
} from '@/features/settings/domain/outboundWebhookErrors'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { getFormatLocale, withLocale } from '@/shared/lib/locale'
import { cn } from '@/shared/lib/utils'
import { AkSwitch, akButton, akLink, akPill, Skeleton } from '@/shared/ui'
import { WebhookConfirmDialog, WebhookSecretDialog } from './WebhookDialogs'
import {
  AnnotatedSection,
  AnnotatedSections,
  settingsRowPadding,
  settingsRowTitle,
} from './SettingsSection'

interface WebhooksTabProps {
  /** Viewers see the webhook and its deliveries but cannot change them. */
  readOnly: boolean
}

interface Draft {
  url: string
  enabled: boolean
  events: OutboundWebhookEvent[]
}

const EVENT_LABEL: Record<OutboundWebhookEvent, 'confirmed' | 'canceled'> = {
  'order.confirmed': 'confirmed',
  'order.canceled': 'canceled',
}

function draftOf(config: OutboundWebhookConfig | null): Draft {
  if (!config)
    return { url: '', enabled: true, events: [...OUTBOUND_WEBHOOK_EVENTS] }
  return {
    url: config.url,
    enabled: config.enabled,
    events: OUTBOUND_WEBHOOK_EVENTS.filter((event) =>
      config.events.includes(event)
    ),
  }
}

function sameDraft(a: Draft, b: Draft): boolean {
  return (
    a.url.trim() === b.url.trim() &&
    a.enabled === b.enabled &&
    a.events.join() === b.events.join()
  )
}

/** One delivery's state as the merchant reads it. */
function deliveryState(delivery: OutboundWebhookDelivery) {
  if (delivery.state === 'pending' && delivery.attempts > 0) return 'retrying'
  return delivery.state
}

const STATE_TONE = {
  delivered: 'brand',
  retrying: 'warning',
  pending: 'neutral',
  delivering: 'info',
  failed: 'danger',
  skipped: 'neutral',
} as const

function deliveryType(type: string): 'confirmed' | 'canceled' | 'test' {
  if (type === 'order.confirmed') return 'confirmed'
  if (type === 'order.canceled') return 'canceled'
  return 'test'
}

/**
 * The organization's outbound webhook: where customer answers are sent, the
 * events, the signing secret and recent deliveries.
 */
export function WebhooksTab({ readOnly }: WebhooksTabProps) {
  const t = useTranslations('settings.standalone.page.webhooks')
  const locale = useLocale()
  const formatLocale = getFormatLocale(locale)
  const { isStandalone, isLoading: isModeLoading } = useAkeedMode()
  const enabledQueries = isStandalone && !isModeLoading
  const config = useQuery(outboundWebhookOptions(enabledQueries))
  const current = config.data?.config ?? null
  const deliveries = useQuery(
    outboundWebhookDeliveriesOptions(enabledQueries && current !== null)
  )
  const save = useSaveOutboundWebhookMutation()
  const rotate = useRotateOutboundWebhookSecretMutation()
  const remove = useRemoveOutboundWebhookMutation()
  const test = useTestOutboundWebhookMutation()

  const [draft, setDraft] = useState<Draft>(() => draftOf(null))
  const [error, setError] = useState<
    OutboundWebhookErrorKey | 'urlRequired' | 'eventsRequired' | null
  >(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<'rotate' | 'remove' | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<
    OutboundWebhookTestResult | OutboundWebhookErrorKey | null
  >(null)
  const urlId = useId()
  const urlErrorId = useId()
  const enabledLabelId = useId()

  // Follow the saved endpoint whenever it loads or changes.
  const loadedAt = config.dataUpdatedAt
  useEffect(() => {
    if (config.isSuccess) setDraft(draftOf(config.data.config))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedAt])

  const saved = draftOf(current)
  const dirty = current === null || !sameDraft(draft, saved)
  const urlError =
    error === 'urlRequired' ||
    (error !== null &&
      URL_ERROR_KEYS.includes(error as OutboundWebhookErrorKey))
  const busy = save.isPending || test.isPending

  const update = (next: Partial<Draft>) => {
    setDraft((previous) => ({ ...previous, ...next }))
    setError(null)
  }

  const toggleEvent = (event: OutboundWebhookEvent, checked: boolean) =>
    update({
      events: OUTBOUND_WEBHOOK_EVENTS.filter((item) =>
        item === event ? checked : draft.events.includes(item)
      ),
    })

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    const url = draft.url.trim()
    if (!url) return setError('urlRequired')
    if (draft.events.length === 0) return setError('eventsRequired')
    setError(null)
    setTestResult(null)
    try {
      const result = await save.mutateAsync({ ...draft, url })
      if (result.signingSecret) setSecret(result.signingSecret)
    } catch (caught) {
      setError(outboundWebhookErrorKey(caught))
    } finally {
      // The settled mutation would otherwise keep the secret as its `data`.
      save.reset()
    }
  }

  const handleTest = async () => {
    setTestResult(null)
    try {
      setTestResult(await test.mutateAsync())
    } catch (caught) {
      setTestResult(outboundWebhookErrorKey(caught))
    }
  }

  const handleConfirm = async () => {
    setConfirmError(null)
    try {
      if (confirming === 'rotate') {
        const result = await rotate.mutateAsync()
        setSecret(result.signingSecret)
        rotate.reset()
      } else {
        await remove.mutateAsync()
        setTestResult(null)
      }
      setConfirming(null)
    } catch (caught) {
      setConfirmError(t(`errors.${outboundWebhookErrorKey(caught)}`))
    }
  }

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(formatLocale, { dateStyle: 'medium' }).format(
      new Date(value)
    )
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(formatLocale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))

  if (config.isPending && config.fetchStatus !== 'idle') {
    return (
      <div className="space-y-3">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    )
  }

  if (config.isError) {
    return (
      <div
        role="alert"
        className="text-ak-danger text-ak-body flex flex-wrap items-center gap-3"
      >
        <AlertTriangle aria-hidden="true" className="size-4.5 shrink-0" />
        <p className="min-w-0 flex-1">
          {t(`errors.${outboundWebhookErrorKey(config.error)}`)}
        </p>
        <button
          type="button"
          onClick={() => void config.refetch()}
          className={akButton({ variant: 'secondary', size: 'table' })}
        >
          {t('retry')}
        </button>
      </div>
    )
  }

  const list = deliveries.data?.deliveries ?? []

  return (
    <>
      <AnnotatedSections>
        <AnnotatedSection title={t('heading')} description={t('help')}>
          <form onSubmit={(event) => void handleSave(event)} noValidate>
            <div
              className={cn(
                'flex items-center justify-between gap-4',
                settingsRowPadding
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="bg-neutral-soft text-ink-muted rounded-ak-control grid size-10 shrink-0 place-items-center">
                  <Webhook aria-hidden="true" className="size-4.5" />
                </span>
                <h3 id={enabledLabelId} className={settingsRowTitle}>
                  {t('enabled')}
                </h3>
              </div>
              <AkSwitch
                aria-labelledby={enabledLabelId}
                checked={draft.enabled}
                disabled={readOnly || busy}
                onCheckedChange={(enabled) => update({ enabled })}
              />
            </div>

            <div
              className={cn(
                'border-line space-y-5 border-t',
                settingsRowPadding
              )}
            >
              <div className="space-y-2">
                <label
                  htmlFor={urlId}
                  className="text-ak-caption text-ink font-semibold"
                >
                  {t('url')}
                </label>
                <input
                  id={urlId}
                  dir="ltr"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={2048}
                  value={draft.url}
                  placeholder="https://example.com/akeed-webhook"
                  disabled={readOnly || busy}
                  onChange={(event) => update({ url: event.target.value })}
                  aria-invalid={urlError}
                  aria-describedby={urlError ? urlErrorId : undefined}
                  className={cn(
                    'border-control-border bg-surface text-ink text-ak-body rounded-ak-control ak-focus h-10 w-full border px-3 text-start disabled:opacity-60',
                    urlError && 'border-ak-danger'
                  )}
                />
                {urlError && (
                  <p
                    id={urlErrorId}
                    role="alert"
                    className="text-ak-caption text-ak-danger"
                  >
                    {t(`errors.${error}`)}
                  </p>
                )}
              </div>
              <fieldset className="space-y-2">
                <legend className="text-ak-caption text-ink font-semibold">
                  {t('events')}
                </legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {OUTBOUND_WEBHOOK_EVENTS.map((event) => (
                    <label
                      key={event}
                      className="text-ak-body text-ink inline-flex items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={draft.events.includes(event)}
                        disabled={readOnly || busy}
                        onChange={(change) =>
                          toggleEvent(event, change.target.checked)
                        }
                        className="accent-brand ak-focus size-4"
                      />
                      {t(`event.${EVENT_LABEL[event]}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {current && (
              <div
                className={cn(
                  'border-line flex flex-wrap items-center justify-between gap-3 border-t',
                  settingsRowPadding
                )}
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-ak-caption text-ink font-semibold">
                    {t('secret')}
                  </p>
                  <div className="text-ak-caption text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1">
                    <code
                      dir="ltr"
                      className="bg-neutral-soft text-ink rounded-md px-1.5 py-px font-mono"
                    >
                      {`whsec_…${current.secretLast4}`}
                    </code>
                    <span>
                      {t('createdAt', {
                        date: formatDate(current.secretRotatedAt),
                      })}
                    </span>
                  </div>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setConfirming('rotate')}
                    disabled={busy}
                    className={akButton({
                      variant: 'secondary',
                      size: 'table',
                    })}
                  >
                    <RefreshCw aria-hidden="true" />
                    {t('rotate')}
                  </button>
                )}
              </div>
            )}

            {!readOnly && (
              <div
                className={cn(
                  'border-line flex flex-wrap items-center gap-3 border-t',
                  settingsRowPadding
                )}
              >
                <button
                  type="submit"
                  disabled={busy || !dirty}
                  aria-busy={save.isPending}
                  className={akButton({ variant: 'primary' })}
                >
                  {save.isPending && (
                    <Loader2
                      aria-hidden="true"
                      className="motion-safe:animate-spin"
                    />
                  )}
                  {t('save')}
                </button>
                {current && (
                  <button
                    type="button"
                    onClick={() => void handleTest()}
                    disabled={busy || dirty}
                    aria-busy={test.isPending}
                    className={akButton({ variant: 'secondary' })}
                  >
                    {test.isPending ? (
                      <Loader2
                        aria-hidden="true"
                        className="motion-safe:animate-spin"
                      />
                    ) : (
                      <Send aria-hidden="true" />
                    )}
                    {t('test')}
                  </button>
                )}
                {testOutcome(testResult)}
                {error && !urlError && (
                  <p
                    role="alert"
                    className="text-ak-caption text-ak-danger inline-flex items-center gap-1.5"
                  >
                    <AlertTriangle aria-hidden="true" className="size-4" />
                    {t(`errors.${error}`)}
                  </p>
                )}
                {current && (
                  <button
                    type="button"
                    onClick={() => setConfirming('remove')}
                    disabled={busy}
                    className={cn(
                      akButton({ variant: 'ghost', size: 'table' }),
                      'text-ak-danger hover:text-ak-danger ms-auto'
                    )}
                  >
                    {t('remove')}
                  </button>
                )}
              </div>
            )}
          </form>
        </AnnotatedSection>

        {current && (
          <AnnotatedSection title={t('recent')}>
            {deliveries.isPending && deliveries.fetchStatus !== 'idle' && (
              <div className={cn('space-y-3', settingsRowPadding)}>
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-5 w-1/3" />
              </div>
            )}
            {deliveries.isError && (
              <p
                role="alert"
                className={cn(
                  'text-ak-danger text-ak-body',
                  settingsRowPadding
                )}
              >
                {t(`errors.${outboundWebhookErrorKey(deliveries.error)}`)}
              </p>
            )}
            {deliveries.isSuccess && list.length === 0 && (
              <p
                className={cn(
                  'text-ak-body text-ink-muted',
                  settingsRowPadding
                )}
              >
                {t('empty')}
              </p>
            )}
            {list.length > 0 && (
              <ul aria-label={t('recent')}>
                {list.map((delivery) => {
                  const state = deliveryState(delivery)
                  return (
                    <li
                      key={delivery.id}
                      className="border-line text-ak-caption text-ink-muted flex items-center gap-3 px-4 py-3 not-first:border-t sm:px-6"
                    >
                      <span className="text-ink text-ak-body min-w-0 shrink-0 font-semibold">
                        {t(`type.${deliveryType(delivery.type)}`)}
                      </span>
                      {delivery.orderReference && (
                        <bdi dir="ltr" className="min-w-0 truncate font-mono">
                          {delivery.orderReference}
                        </bdi>
                      )}
                      <span className="ms-auto flex shrink-0 items-center gap-3">
                        {delivery.lastStatusCode !== null && (
                          <span
                            dir="ltr"
                            className="hidden tabular-nums sm:inline"
                          >
                            HTTP {delivery.lastStatusCode}
                          </span>
                        )}
                        <time
                          dateTime={delivery.createdAt}
                          className="hidden md:inline"
                        >
                          {formatDateTime(delivery.createdAt)}
                        </time>
                        <span
                          className={akPill({ tone: STATE_TONE[state] })}
                          title={t('attempts', { count: delivery.attempts })}
                        >
                          {t(`state.${state}`)}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </AnnotatedSection>
        )}
      </AnnotatedSections>

      <p className="text-ak-caption mt-6">
        <a
          href={withLocale('/docs/webhooks', locale)}
          target="_blank"
          rel="noreferrer"
          className={cn(akLink, 'text-ak-caption min-h-8')}
        >
          {t('guide')}
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 rtl:-scale-x-100"
          />
          <span className="sr-only">({t('newTab')})</span>
        </a>
      </p>

      <WebhookSecretDialog secret={secret} onDone={() => setSecret(null)} />
      <WebhookConfirmDialog
        kind={confirming}
        isWorking={rotate.isPending || remove.isPending}
        error={confirmError}
        onConfirm={() => void handleConfirm()}
        onDismiss={() => {
          setConfirming(null)
          setConfirmError(null)
        }}
      />
    </>
  )

  function testOutcome(
    result: OutboundWebhookTestResult | OutboundWebhookErrorKey | null
  ) {
    if (result === null) return null
    if (typeof result === 'string')
      return (
        <p
          role="alert"
          className="text-ak-caption text-ak-danger inline-flex items-center gap-1.5"
        >
          <AlertTriangle aria-hidden="true" className="size-4" />
          {t(`errors.${result}`)}
        </p>
      )
    if (result.delivered)
      return (
        <p
          role="status"
          className="text-ak-caption text-brand-ink inline-flex items-center gap-1.5"
        >
          <Check aria-hidden="true" className="size-4" />
          {t('testDelivered', { status: result.statusCode ?? 200 })}
        </p>
      )
    return (
      <p
        role="alert"
        className="text-ak-caption text-ak-danger inline-flex items-center gap-1.5"
      >
        <AlertTriangle aria-hidden="true" className="size-4" />
        {result.statusCode !== null
          ? t('testFailed', { status: result.statusCode })
          : t('testUnreachable')}
      </p>
    )
  }
}
