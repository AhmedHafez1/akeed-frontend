'use client'

import type { ReactNode } from 'react'
import { BlockStack, Button, SkeletonBodyText, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { formatCount } from '../../../../lib/orderDisplay'
import type { MessageUsageView } from '../../../../model/messageUsage.model'

const FILL_BY_STATE = {
  ok: 'var(--p-color-bg-fill-brand)',
  warning: 'var(--p-color-bg-fill-warning)',
  exhausted: 'var(--p-color-bg-fill-critical)',
} as const

interface UsagePanelProps {
  view: MessageUsageView
  isRefreshing: boolean
  onRetry: () => void
  onChoosePlan: () => void
  /** Extra messages this period, while they are on. */
  extraMeter?: ReactNode
}

/**
 * The allowance in full: what it is, used of total, what is left and what
 * happens when it runs out, with one way to choose a plan. A failed read
 * keeps the last known numbers and says so; it never shows a false zero.
 */
export function UsagePanel({
  view,
  isRefreshing,
  onRetry,
  onChoosePlan,
  extraMeter,
}: UsagePanelProps) {
  const t = useTranslations('dashboard.headerTools.usage')
  const tPlans = useTranslations('billing.embeddedPlans')
  const { locale } = useLocaleInfo()

  const retry = (
    <Button
      variant="plain"
      loading={isRefreshing}
      onClick={onRetry}
      accessibilityLabel={t('retryLabel')}
    >
      {t('retry')}
    </Button>
  )
  const choosePlan = (
    <div>
      <Button variant="primary" onClick={onChoosePlan}>
        {t('cta')}
      </Button>
    </div>
  )

  if (view.kind === 'loading') {
    return <SkeletonBodyText lines={3} />
  }

  if (view.kind === 'unavailable') {
    return (
      <BlockStack gap="300">
        <Text as="p" tone="subdued">
          {t('unavailable')}
        </Text>
        <div>{retry}</div>
        {choosePlan}
      </BlockStack>
    )
  }

  const allowanceLabel = t(`allowance.${view.allowance}`)
  const usedOf = t('usedOf', {
    used: formatCount(view.used, locale),
    limit: formatCount(view.limit, locale),
  })
  const exhausted = view.state === 'exhausted'
  const hasLimit = view.limit > 0
  // Below the warning threshold the counts are all a merchant needs; the
  // consequence and the plan action appear from 80%.
  const needsPlan = view.state !== 'ok'
  // With extra messages on, confirmations carry on past the allowance, so
  // the panel shows the two meters only: no warning and no plan action.
  const carriesOn = Boolean(extraMeter)
  const showConsequence = needsPlan && !carriesOn
  const showChoosePlan = needsPlan && !carriesOn

  if (view.pools) {
    const rows = [
      { key: 'akeed', pool: view.pools.akeed },
      { key: 'ownNumber', pool: view.pools.ownNumber },
    ] as const
    return (
      <BlockStack gap="300">
        <Text as="p" fontWeight="semibold">
          {allowanceLabel}
        </Text>
        {rows.map(({ key, pool }) => {
          const label = t(`pools.${key}`)
          if (key === 'ownNumber' && view.ownNumberUnlimited) {
            return (
              <BlockStack key={key} gap="100">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <Text as="p">{label}</Text>
                  {pool.remaining > 0 && (
                    <Text as="p" tone="subdued">
                      {tPlans('unlimitedUsage', {
                        count: formatCount(pool.used, locale),
                      })}
                    </Text>
                  )}
                </div>
                {pool.remaining <= 0 && (
                  <Text as="p" tone="caution">
                    {tPlans('ownNumberLimitReached')}
                  </Text>
                )}
              </BlockStack>
            )
          }
          const text = t('usedOf', {
            used: formatCount(pool.used, locale),
            limit: formatCount(pool.limit, locale),
          })
          return (
            <BlockStack key={key} gap="100">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <Text as="p">{label}</Text>
                <Text as="p" tone="subdued">
                  {text}
                </Text>
              </div>
              {pool.limit > 0 && (
                <div
                  role="progressbar"
                  aria-label={label}
                  aria-valuemin={0}
                  aria-valuemax={pool.limit}
                  aria-valuenow={Math.min(pool.used, pool.limit)}
                  aria-valuetext={text}
                  className="h-[5px] w-full overflow-hidden rounded-full"
                  style={{ background: 'var(--p-color-bg-fill-secondary)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (pool.used / pool.limit) * 100)}%`,
                      background:
                        pool.used >= pool.limit
                          ? FILL_BY_STATE.exhausted
                          : FILL_BY_STATE.ok,
                    }}
                  />
                </div>
              )}
            </BlockStack>
          )
        })}
        <Text as="p" tone="subdued">
          {t('pools.note')}
        </Text>
        {extraMeter}
        {showConsequence && (
          <Text as="p" tone="subdued">
            {t(exhausted ? 'consequenceExhausted' : 'consequence')}
          </Text>
        )}
        {view.stale && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Text as="p" tone="caution">
              {t('stale')}
            </Text>
            {retry}
          </div>
        )}
        {showChoosePlan && choosePlan}
      </BlockStack>
    )
  }

  return (
    <BlockStack gap="300">
      <BlockStack gap="200">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Text as="p" fontWeight="semibold">
            {allowanceLabel}
          </Text>
          <Text as="p" tone="subdued">
            {usedOf}
          </Text>
        </div>
        {hasLimit && (
          <div
            role="progressbar"
            aria-label={allowanceLabel}
            aria-valuemin={0}
            aria-valuemax={view.limit}
            aria-valuenow={Math.min(view.used, view.limit)}
            aria-valuetext={usedOf}
            className="h-[5px] w-full overflow-hidden rounded-full"
            style={{ background: 'var(--p-color-bg-fill-secondary)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${view.fill}%`,
                background: FILL_BY_STATE[view.state],
              }}
            />
          </div>
        )}
      </BlockStack>
      {hasLimit && !carriesOn && (
        <Text
          as="p"
          fontWeight="semibold"
          tone={
            exhausted
              ? 'critical'
              : view.state === 'warning'
                ? 'caution'
                : undefined
          }
        >
          {t('remaining', {
            count: view.remaining,
            formatted: formatCount(view.remaining, locale),
          })}
        </Text>
      )}
      {extraMeter}
      {showConsequence && (
        <Text as="p" tone="subdued">
          {t(exhausted ? 'consequenceExhausted' : 'consequence')}
        </Text>
      )}
      {view.stale && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Text as="p" tone="caution">
            {t('stale')}
          </Text>
          {retry}
        </div>
      )}
      {showChoosePlan && choosePlan}
    </BlockStack>
  )
}
