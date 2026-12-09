'use client'

import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  Icon,
  InlineGrid,
  InlineStack,
  ProgressBar,
  Text,
} from '@shopify/polaris'
import { InfoIcon, RefreshIcon } from '@shopify/polaris-icons'
import { useLocale, useTranslations } from 'next-intl'
import {
  ExtraMessagesCard,
  PLAN_NAME_KEYS,
  PlanAllowanceSummary,
  extraMessagesCarryOn,
  formatMessageCount,
  useExtraMessages,
  useExtraMessagesFormat,
} from '@/features/billing'
import type {
  OnboardingBillingPlanConfig,
  OnboardingBillingPlanId,
} from '@/features/onboarding'
import type { SettingsResponse } from '@/features/settings/api/settingsApi'
import { getFormatLocale } from '@/shared/lib/locale'
import {
  recommendPlan,
  resolvePrimaryPlanId,
  resolvePlanUsageBanner,
  usagePercent,
} from '@/features/settings/domain/planUsage'
import type { EmbeddedSettingsModel } from '@/features/settings/domain/useEmbeddedSettings'
import type { PlanNumberState } from '@/features/settings/domain/planNumber'
import type { UsagePools } from '@/shared/types/usagePools'

interface PlanTabProps {
  model: EmbeddedSettingsModel
  data: SettingsResponse
  ownNumber?: PlanNumberState
  onOpenWhatsapp?: () => void
}

export function PlanTab({
  model,
  data,
  ownNumber = {
    status: 'unknown',
    visible: false,
    connected: false,
    canConnect: false,
  },
  onOpenWhatsapp,
}: PlanTabProps) {
  const t = useTranslations('settings.embedded.plan')
  const tPlans = useTranslations('billing.embeddedPlans')
  const tNames = useTranslations('embeddedOnboarding')
  const tRequired = useTranslations('shopifyPlanRequired')
  const locale = useLocale()

  const { state, billing } = data
  const pools = ownNumber.connected ? (billing.usage.pools ?? null) : null
  const planName = (id: OnboardingBillingPlanId) => tNames(PLAN_NAME_KEYS[id])
  const status = state.sendingAvailability
  const currentPlanId = status
    ? status.currentPlanId
    : billing.currentPlanId !== undefined
      ? billing.currentPlanId
      : ['active', 'not_required'].includes(state.billingStatus ?? '') ||
          (state.billingStatus === 'paid_through' && state.paidThroughAt)
        ? state.billingPlanId
        : null
  const lastPlanId = status?.lastPlanId ?? state.billingPlanId
  const cancellationDate =
    status?.cancelledAt && Number.isFinite(Date.parse(status.cancelledAt))
      ? new Intl.DateTimeFormat(getFormatLocale(locale), {
          dateStyle: 'medium',
          timeZone: state.timezone,
        }).format(new Date(status.cancelledAt))
      : null
  const endedStatus =
    status?.planState === 'frozen' || state.billingStatus === 'frozen'
      ? tRequired('frozen')
      : status?.planState === 'cancelled' ||
          ['cancelled', 'canceled'].includes(state.billingStatus ?? '')
        ? cancellationDate
          ? tRequired('cancelledOn', { date: cancellationDate })
          : tRequired('cancelled')
        : tRequired('inactive')
  const currentPlan = billing.plans.find((plan) => plan.id === currentPlanId)
  const isFree = !currentPlan || currentPlan.amount === 0
  const { periodEnd } = billing.usage
  // A hidden own-number pool must not be included in the visible Akeed meter.
  const { used, limit } = billing.usage.pools?.akeed ?? billing.usage
  const percent = usagePercent(used, limit)
  const banner = resolvePlanUsageBanner({
    active: Boolean(currentPlanId),
    used: billing.usage.used,
    limit: billing.usage.limit,
    pools: billing.usage.pools,
    number: ownNumber,
  })
  const remaining = Math.max(0, limit - used)
  const paidThroughAt = billing.paidThroughAt ?? null
  const paidThroughDate = paidThroughAt
    ? new Intl.DateTimeFormat(`${getFormatLocale(locale)}-u-nu-latn`, {
        dateStyle: 'long',
      }).format(new Date(paidThroughAt))
    : null
  // `periodEnd` is a calendar date, so it is read in UTC, not the browser zone.
  // A paid-through period ends at its date instead of renewing.
  const renewalDate =
    periodEnd && !paidThroughDate
      ? new Intl.DateTimeFormat(`${getFormatLocale(locale)}-u-nu-latn`, {
          dateStyle: 'long',
          timeZone: 'UTC',
        }).format(new Date(periodEnd))
      : null
  // Shopify-billed stores see the plans; only owners and admins can subscribe.
  const isShopifyBilled =
    state.billingManagement?.mode === 'shopify' &&
    state.billingManagement.canManageBilling === true
  const canSubscribe = state.permissions.canUpdateConfiguration
  // On Shopify's own plan page a paid store picks its plan there, so the
  // cards would only make it choose twice; Starter and planless stores keep
  // them to compare plans first.
  const opensShopifyPlans =
    isShopifyBilled &&
    state.billingCheckoutMode === 'hosted' &&
    Boolean(currentPlanId) &&
    !isFree
  const extraMessages = useExtraMessages({ enabled: isShopifyBilled })
  const extraFormat = useExtraMessagesFormat()
  // Extra messages carry on past the plan, so its "run out" warning would
  // mislead: the low banner says so and the used-up one gives way to the card.
  const carryOn = extraMessagesCarryOn(extraMessages.view)
  const shownBanner =
    banner && !(carryOn && banner.kind === 'exhausted') ? banner : null
  const changePlan = () => {
    if (currentPlanId) void model.subscribe(currentPlanId)
  }
  const sentLast30Days = billing.messagesSentLast30Days ?? 0
  const paidPlans = billing.plans.filter((plan) => plan.amount > 0)
  const usagePools = billing.usage.pools
  // Each candidate plan is sized with its own pools, from the API.
  const byPool =
    billing.messagesSentLast30DaysByPool && usagePools
      ? billing.messagesSentLast30DaysByPool
      : null
  const recommendedId = recommendPlan(billing.plans, sentLast30Days, byPool)
  // Early renewal is a legacy action and requires a live paid subscription.
  const allowEarlyRenew = (state.billingCheckoutMode ?? 'legacy') === 'legacy'
  const paidThroughChargesNow = Boolean(paidThroughDate) && !allowEarlyRenew
  const renewablePlanId =
    allowEarlyRenew && !paidThroughDate ? (billing.currentPlanId ?? null) : null
  const primaryId = resolvePrimaryPlanId(
    billing.plans,
    currentPlanId ?? null,
    recommendedId
  )

  const canRenew =
    !isFree && Boolean(currentPlanId && currentPlanId === renewablePlanId)
  const billingAction =
    banner?.tone === 'critical' &&
    !ownNumber.connected &&
    isShopifyBilled &&
    canSubscribe
      ? {
          content:
            canRenew && currentPlanId
              ? t('renew', { plan: planName(currentPlanId) })
              : tRequired('choosePlan'),
          disabled: model.subscribingPlanId !== null,
          loading: canRenew && model.subscribingPlanId === currentPlanId,
          onAction: () => {
            if (canRenew && currentPlanId)
              void model.subscribe(currentPlanId, { renew: true })
            else if (opensShopifyPlans) changePlan()
            else {
              const heading = document.getElementById('settings-plan-options')
              heading?.scrollIntoView({ block: 'start' })
              heading?.focus({ preventScroll: true })
            }
          },
        }
      : undefined
  const numberAction =
    banner &&
    !['low', 'exhausted'].includes(banner.kind) &&
    ownNumber.visible &&
    onOpenWhatsapp
      ? {
          content: t(
            banner.kind === 'connect'
              ? 'allowanceBanner.connectAction'
              : banner.kind === 'setup'
                ? 'allowanceBanner.setupAction'
                : banner.kind === 'reconnect' && ownNumber.canConnect
                  ? 'allowanceBanner.reconnectAction'
                  : 'allowanceBanner.reviewAction'
          ),
          onAction: onOpenWhatsapp,
        }
      : undefined
  const bannerTitle = !banner
    ? ''
    : banner.kind === 'low'
      ? t(isFree ? 'warningTitleFree' : 'warningTitle', {
          remaining: banner.remaining,
        })
      : banner.kind === 'exhausted'
        ? t('criticalTitle')
        : t(`allowanceBanner.${banner.kind}Title`)
  const bannerBody = !banner
    ? ''
    : banner.kind === 'low'
      ? carryOn && extraMessages.view
        ? t('warningBodyExtra', {
            rate: extraFormat.money(extraMessages.view.rateMicros ?? 0),
            cap: extraFormat.money(extraMessages.view.capMicros ?? 0),
          })
        : renewalDate
          ? t('warningBodyRenews', { date: renewalDate })
          : t('warningBody')
      : banner.kind === 'exhausted'
        ? t('criticalBody')
        : banner.kind === 'connect'
          ? t(
              canRenew
                ? 'allowanceBanner.connectRenewBody'
                : 'allowanceBanner.connectChooseBody'
            )
          : t(`allowanceBanner.${banner.kind}Body`)
  const poolNote = renewalDate
    ? t('pools.noteRenews', { date: renewalDate })
    : isFree
      ? `${tPlans('oneTime')} ${tPlans('ownNumber.note')}`
      : paidThroughDate
        ? tPlans('ownNumber.note')
        : t('pools.note')

  return (
    <BlockStack gap="400">
      {paidThroughDate && (
        <Banner tone="info">
          <p>
            {tPlans(
              paidThroughChargesNow
                ? 'paidThroughChargesNow'
                : 'paidThroughNote',
              { date: paidThroughDate }
            )}
          </p>
        </Banner>
      )}
      {shownBanner && (
        <Banner
          tone={shownBanner.tone}
          title={bannerTitle}
          action={billingAction ?? numberAction}
          secondaryAction={billingAction ? numberAction : undefined}
        >
          <p>{bannerBody}</p>
        </Banner>
      )}

      <Card>
        <BlockStack gap="300">
          <InlineStack align="space-between" blockAlign="center" gap="200">
            <InlineStack gap="200" blockAlign="center">
              <Text as="h2" variant="headingMd">
                {currentPlanId
                  ? t('currentPlan', { plan: planName(currentPlanId) })
                  : tRequired('noPlan')}
              </Text>
              {currentPlanId && (
                <Badge>{isFree ? t('badgeFree') : t('badgeMonthly')}</Badge>
              )}
            </InlineStack>
            {opensShopifyPlans && canSubscribe && (
              <Button
                loading={model.subscribingPlanId !== null}
                onClick={changePlan}
              >
                {t('changePlan')}
              </Button>
            )}
          </InlineStack>
          {!currentPlanId && (
            <BlockStack gap="200">
              {lastPlanId && (
                <Text as="p">
                  {tRequired('previousStatus', {
                    plan: planName(lastPlanId),
                    status: endedStatus,
                  })}
                </Text>
              )}
              <Text as="p" tone="subdued">
                {tRequired('usageEnded')}
              </Text>
            </BlockStack>
          )}
          {currentPlanId &&
            (pools ? (
              <PoolMeters
                pools={pools}
                note={poolNote}
                ownNumberUnlimited={currentPlan?.ownNumberUnlimited === true}
              />
            ) : (
              <>
                {billing.usage.pools && (
                  <Text as="p" tone="subdued">
                    {t('pools.akeed')}
                  </Text>
                )}
                <InlineStack
                  align="space-between"
                  blockAlign="baseline"
                  gap="300"
                >
                  <div id="settings-usage-label">
                    <InlineStack gap="200" blockAlign="baseline">
                      <Text as="span" variant="heading2xl">
                        <bdi>{formatMessageCount(used)}</bdi>
                      </Text>
                      <Text as="span" tone="subdued">
                        {tPlans('usedOf', { limit: formatMessageCount(limit) })}
                      </Text>
                    </InlineStack>
                  </div>
                  <Text as="p" fontWeight="semibold">
                    {tPlans('remaining', {
                      count: remaining,
                      formatted: formatMessageCount(remaining),
                    })}
                  </Text>
                </InlineStack>
                <ProgressBar
                  progress={percent}
                  tone={percent >= 100 ? 'critical' : 'primary'}
                  size="small"
                  ariaLabelledBy="settings-usage-label"
                  animated={false}
                />
              </>
            ))}
          {/* The pools say when they renew themselves. */}
          {currentPlanId && !pools && !paidThroughDate && (
            <div className="grid grid-cols-[20px_minmax(0,1fr)] items-start gap-2">
              <span className="flex h-5 w-5 items-center justify-center">
                <Icon
                  source={renewalDate ? RefreshIcon : InfoIcon}
                  tone="subdued"
                />
              </span>
              <Text as="p" tone="subdued">
                {renewalDate
                  ? tPlans('renews', {
                      limit: formatMessageCount(limit),
                      date: renewalDate,
                    })
                  : tPlans('oneTime')}
              </Text>
            </div>
          )}
        </BlockStack>
      </Card>

      {isShopifyBilled && (
        <ExtraMessagesCard
          view={extraMessages.view}
          isLoading={extraMessages.isLoading}
          isError={extraMessages.isError}
          isSaving={extraMessages.isSaving}
          canEdit={canSubscribe}
          onRetry={extraMessages.retry}
          onSwitchOn={extraMessages.switchOn}
          onSwitchOff={extraMessages.switchOff}
        />
      )}

      {model.planError && (
        <Banner tone="critical" onDismiss={model.dismissPlanError}>
          <p>{model.planError}</p>
        </Banner>
      )}

      {opensShopifyPlans ? null : isShopifyBilled ? (
        <>
          <div id="settings-plan-options" tabIndex={-1}>
            <Text as="h2" variant="headingLg">
              {tPlans('heading')}
            </Text>
          </div>
          <InlineGrid columns={{ xs: 1, md: 2, lg: 4 }} gap="400">
            {paidPlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                name={planName(plan.id)}
                // During a paid-through period the plan can be subscribed to,
                // so its card offers that rather than a disabled "current".
                isCurrent={plan.id === currentPlanId && !paidThroughDate}
                canRenew={plan.id === renewablePlanId}
                isRecommended={plan.id === recommendedId}
                isPrimary={plan.id === primaryId}
                showsOwnNumber={ownNumber.visible}
                sentLast30Days={sentLast30Days}
                isSubscribing={model.subscribingPlanId === plan.id}
                isBusy={!canSubscribe || model.subscribingPlanId !== null}
                onSubscribe={() => void model.subscribe(plan.id)}
                onRenew={() => void model.subscribe(plan.id, { renew: true })}
              />
            ))}
          </InlineGrid>
          <Text as="p" tone="subdued">
            {tPlans('rulesLine')}
          </Text>
          <Text as="p" tone="subdued">
            {tPlans('footer')}
            {ownNumber.visible && ` ${tPlans('ownNumber.note')}`}
          </Text>
        </>
      ) : (
        <Banner tone="info">
          <p>{t('billingManaged')}</p>
        </Banner>
      )}
    </BlockStack>
  )
}

/** The Akeed and own-number pools, side by side, for one billing period. */
function PoolMeters({
  pools,
  note,
  ownNumberUnlimited,
}: {
  pools: UsagePools
  note: string
  ownNumberUnlimited: boolean
}) {
  const t = useTranslations('settings.embedded.plan.pools')
  const tPlans = useTranslations('billing.embeddedPlans')
  const rows = [
    { key: 'akeed', pool: pools.akeed },
    { key: 'ownNumber', pool: pools.ownNumber },
  ] as const
  return (
    <BlockStack gap="300">
      <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
        {rows.map(({ key, pool }) => {
          const labelId = `settings-pool-${key}`
          if (key === 'ownNumber' && ownNumberUnlimited) {
            return (
              <BlockStack key={key} gap="200">
                <Text as="p" tone="subdued">
                  {t(key)}
                </Text>
                {pool.remaining <= 0 ? (
                  <Text as="p" tone="caution">
                    {tPlans('ownNumberLimitReached')}
                  </Text>
                ) : (
                  <Text as="p">
                    {tPlans('unlimitedUsage', {
                      count: formatMessageCount(pool.used),
                    })}
                  </Text>
                )}
              </BlockStack>
            )
          }
          return (
            <BlockStack key={key} gap="200">
              <Text as="p" tone="subdued" id={labelId}>
                {t(key)}
              </Text>
              <InlineStack gap="200" blockAlign="baseline">
                <Text as="span" variant="headingXl">
                  <bdi>{formatMessageCount(pool.used)}</bdi>
                </Text>
                <Text as="span" tone="subdued">
                  {tPlans('usedOf', { limit: formatMessageCount(pool.limit) })}
                </Text>
              </InlineStack>
              <ProgressBar
                progress={usagePercent(pool.used, pool.limit)}
                tone={pool.used >= pool.limit ? 'critical' : 'primary'}
                size="small"
                ariaLabelledBy={labelId}
                animated={false}
              />
              <Text as="p" tone="subdued">
                {tPlans('remaining', {
                  count: pool.remaining,
                  formatted: formatMessageCount(pool.remaining),
                })}
              </Text>
            </BlockStack>
          )
        })}
      </InlineGrid>
      <Text as="p" tone="subdued">
        {note}
      </Text>
    </BlockStack>
  )
}

interface PlanCardProps {
  plan: OnboardingBillingPlanConfig
  name: string
  isCurrent: boolean
  /** The current plan is live and paid, so it can be bought again now. */
  canRenew: boolean
  isRecommended: boolean
  isPrimary: boolean
  showsOwnNumber: boolean
  sentLast30Days: number
  isSubscribing: boolean
  isBusy: boolean
  onSubscribe: () => void
  onRenew: () => void
}

function PlanCard({
  plan,
  name,
  isCurrent,
  canRenew,
  isRecommended,
  isPrimary,
  showsOwnNumber,
  sentLast30Days,
  isSubscribing,
  isBusy,
  onSubscribe,
  onRenew,
}: PlanCardProps) {
  const t = useTranslations('settings.embedded.plan')
  const tPlans = useTranslations('billing.embeddedPlans')

  return (
    <div
      className="h-full"
      style={{
        background: 'var(--p-color-bg-surface)',
        borderRadius: 'var(--p-border-radius-300)',
        padding: 'var(--p-space-400)',
        boxShadow: isRecommended
          ? 'inset 0 0 0 var(--p-border-width-050) var(--p-color-border-emphasis)'
          : 'inset 0 0 0 var(--p-border-width-025) var(--p-color-border)',
      }}
    >
      <PlanAllowanceSummary
        planId={plan.id}
        name={name}
        amount={plan.amount}
        currencyCode={plan.currencyCode}
        includedVerifications={plan.includedVerifications}
        ownNumberIncludedVerifications={plan.ownNumberIncludedVerifications}
        showsOwnNumber={showsOwnNumber}
        variesByCountry={plan.allowanceVariesByCountry}
        extraMessageRateMicros={plan.extraMessageRateMicros}
        trailing={
          isRecommended && <Badge tone="info">{tPlans('fitsUsage')}</Badge>
        }
        note={
          isRecommended && (
            <Text as="p" tone="subdued">
              {tPlans('fitsUsageReason', {
                count: formatMessageCount(sentLast30Days),
              })}
            </Text>
          )
        }
        action={
          isCurrent && canRenew ? (
            <BlockStack gap="200">
              <Button
                fullWidth
                loading={isSubscribing}
                disabled={isBusy && !isSubscribing}
                onClick={onRenew}
              >
                {t('renew', { plan: name })}
              </Button>
              <Text as="p" variant="bodySm" tone="subdued">
                {tPlans('renewNote')}
              </Text>
            </BlockStack>
          ) : isCurrent ? (
            <Button fullWidth disabled>
              {t('currentPlanButton')}
            </Button>
          ) : (
            <Button
              fullWidth
              variant={isPrimary ? 'primary' : 'secondary'}
              loading={isSubscribing}
              disabled={isBusy && !isSubscribing}
              onClick={onSubscribe}
            >
              {t('subscribe', { plan: name })}
            </Button>
          )
        }
      />
    </div>
  )
}
