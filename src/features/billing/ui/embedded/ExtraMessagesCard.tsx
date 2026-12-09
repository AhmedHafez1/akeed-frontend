'use client'

import { useState } from 'react'
import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  InlineStack,
  SkeletonBodyText,
  Text,
} from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import {
  capInputText,
  isExtraMessagesWaiting,
  parseCapInput,
  type CapInputProblem,
  type ExtraMessagesView,
} from '@/features/billing/domain/extraMessages'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'
import { ExtraMessagesLimitField } from './ExtraMessagesLimitField'
import { SwitchOnExtraMessagesModal } from './SwitchOnExtraMessagesModal'

interface ExtraMessagesCardProps {
  view: ExtraMessagesView | null
  isLoading: boolean
  isError: boolean
  isSaving: boolean
  /** Owners and admins; others read it only. */
  canEdit: boolean
  onRetry: () => void
  onSwitchOn: (capMicros: number) => Promise<unknown>
  onSwitchOff: () => Promise<unknown>
  /** Says the change was saved, in the host's own way. */
  onSaved?: () => void
}

const NEAR_CAP_PERCENT = 90

/**
 * The Plan tab's extra-message switch: off with an offer, on with the rate,
 * limit and this period's spend, the limit edited in place, and a pause
 * when a new plan's rate is waiting to be accepted. Nothing shows for a
 * store that is not offered extra messages.
 */
export function ExtraMessagesCard({
  view,
  isLoading,
  isError,
  isSaving,
  canEdit,
  onRetry,
  onSwitchOn,
  onSwitchOff,
  onSaved,
}: ExtraMessagesCardProps) {
  const t = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const [isSwitchingOn, setIsSwitchingOn] = useState(false)
  const [limitText, setLimitText] = useState<string | null>(null)
  const [problem, setProblem] = useState<CapInputProblem | null>(null)
  const [failed, setFailed] = useState(false)

  if (isLoading)
    return (
      <Card>
        <SkeletonBodyText lines={3} />
      </Card>
    )
  if (isError && !view)
    return (
      <Card>
        <BlockStack gap="200" inlineAlign="start">
          <Text as="p" tone="subdued">
            {t('loadError')}
          </Text>
          <Button variant="plain" onClick={onRetry}>
            {t('retry')}
          </Button>
        </BlockStack>
      </Card>
    )
  if (!view?.offered || view.rateMicros === null || !view.capLimits) return null

  const rateMicros = view.rateMicros
  const limits = view.capLimits
  const rate = format.money(rateMicros)
  const paused = view.enabled && view.needsConsent
  const waiting = isExtraMessagesWaiting(view)
  const status = paused
    ? 'paused'
    : waiting
      ? 'waiting'
      : view.enabled
        ? 'on'
        : 'off'
  const run = async (change: () => Promise<unknown>) => {
    setFailed(false)
    try {
      await change()
      onSaved?.()
      return true
    } catch {
      setFailed(true)
      return false
    }
  }
  const saveLimit = async () => {
    const parsed = parseCapInput(limitText ?? '', limits)
    if ('problem' in parsed) {
      setProblem(parsed.problem)
      return
    }
    if (await run(() => onSwitchOn(parsed.capMicros))) setLimitText(null)
  }

  const header = (
    <InlineStack gap="200" blockAlign="center">
      <Text as="h2" variant="headingMd">
        {t('title')}
      </Text>
      <Badge
        tone={
          status === 'paused' || status === 'waiting'
            ? 'warning'
            : status === 'on'
              ? 'success'
              : undefined
        }
      >
        {t(`status.${status}`)}
      </Badge>
    </InlineStack>
  )
  const error = failed && (
    <Text as="p" tone="critical">
      {t('saveError')}
    </Text>
  )
  const viewerNote = !canEdit && (
    <Text as="p" tone="subdued">
      {t('viewer')}
    </Text>
  )

  let body
  if (!view.enabled) {
    body = (
      <BlockStack gap="300">
        {header}
        <Text as="p">{t('offBody', { rate })}</Text>
        <div>
          <Button
            variant="primary"
            disabled={!canEdit}
            onClick={() => setIsSwitchingOn(true)}
          >
            {t('switchOn')}
          </Button>
        </div>
        {viewerNote}
      </BlockStack>
    )
  } else if (paused) {
    const cap = view.capMicros ?? limits.defaultMicros
    body = (
      <BlockStack gap="300">
        {header}
        <Banner
          tone="warning"
          title={t('rateTitle', { rate })}
          action={
            canEdit
              ? {
                  content: t('rateAction', { rate }),
                  loading: isSaving,
                  onAction: () => void run(() => onSwitchOn(cap)),
                }
              : undefined
          }
        >
          <p>{t('rateBody')}</p>
        </Banner>
        {canEdit ? (
          <div>
            <Button
              variant="plain"
              disabled={isSaving}
              onClick={() => void run(onSwitchOff)}
            >
              {t('switchOff')}
            </Button>
          </div>
        ) : (
          viewerNote
        )}
        {error}
      </BlockStack>
    )
  } else {
    const cap = view.capMicros ?? limits.defaultMicros
    const spent = view.period?.micros ?? 0
    const percent = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0
    const usage = t('usage', {
      ...format.count(view.period?.count ?? 0),
      spent: format.money(spent),
      cap: format.money(cap),
    })
    const trialDate = view.inTrial ? format.date(view.trialEndsAt) : null
    body = (
      <BlockStack gap="400">
        <BlockStack gap="200">
          {header}
          <Text as="p">{t('onBody', { rate, cap: format.money(cap) })}</Text>
          {waiting && (
            <Text as="p" tone="caution">
              {t('waitingBody')}
            </Text>
          )}
        </BlockStack>
        {trialDate ? (
          <Text as="p" tone="subdued">
            {t('trial', { date: trialDate })}
          </Text>
        ) : (
          <BlockStack gap="200">
            <InlineStack align="space-between" blockAlign="baseline" gap="300">
              <Text as="p" tone="subdued" id="extra-messages-period">
                {t('period')}
              </Text>
              <Text as="p">{usage}</Text>
            </InlineStack>
            <div
              role="progressbar"
              aria-labelledby="extra-messages-period"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percent)}
              aria-valuetext={usage}
              className="h-[5px] w-full overflow-hidden rounded-full"
              style={{ background: 'var(--p-color-bg-fill-secondary)' }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${percent}%`,
                  background:
                    percent >= NEAR_CAP_PERCENT
                      ? 'var(--p-color-bg-fill-critical)'
                      : 'var(--p-color-bg-fill-brand)',
                }}
              />
            </div>
          </BlockStack>
        )}
        {limitText !== null ? (
          <BlockStack gap="300">
            <ExtraMessagesLimitField
              value={limitText}
              onChange={(next) => {
                setLimitText(next)
                setProblem(null)
              }}
              problem={problem}
              rateMicros={rateMicros}
              limits={limits}
              disabled={isSaving}
            />
            <InlineStack gap="200">
              <Button
                variant="primary"
                loading={isSaving}
                onClick={() => void saveLimit()}
              >
                {t('save')}
              </Button>
              <Button
                disabled={isSaving}
                onClick={() => {
                  setLimitText(null)
                  setProblem(null)
                }}
              >
                {t('cancel')}
              </Button>
            </InlineStack>
          </BlockStack>
        ) : (
          <BlockStack gap="200">
            <InlineStack gap="200" blockAlign="center">
              <Button
                disabled={!canEdit || isSaving}
                onClick={() => setLimitText(capInputText(cap))}
              >
                {t('changeLimit')}
              </Button>
              <Button
                variant="plain"
                disabled={!canEdit || isSaving}
                onClick={() => void run(onSwitchOff)}
              >
                {t('switchOff')}
              </Button>
            </InlineStack>
            {viewerNote}
          </BlockStack>
        )}
        {error}
      </BlockStack>
    )
  }

  return (
    <>
      <Card>{body}</Card>
      {isSwitchingOn && (
        <SwitchOnExtraMessagesModal
          open
          view={view}
          isSaving={isSaving}
          onClose={() => setIsSwitchingOn(false)}
          onSwitchOn={async (capMicros) => {
            await onSwitchOn(capMicros)
            onSaved?.()
          }}
        />
      )}
    </>
  )
}
