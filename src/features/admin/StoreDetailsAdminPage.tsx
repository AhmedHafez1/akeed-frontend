'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Coins,
  ExternalLink,
  FlaskConical,
  Gauge,
  ListChecks,
  Loader2,
  RefreshCw,
  Store as StoreIcon,
  Wallet,
} from 'lucide-react'
import { Badge, Button, Skeleton } from '@/shared/ui'
import { StatusBadge } from '@/shared/ui/status-badge'
import { cn } from '@/shared/lib/utils'
import { countryName } from '@/shared/lib/country'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { useShippingMessageStatus } from '@/features/dashboard'
import type {
  AdminStoreDetail,
  AdminStoreMilestone,
  AdminStoreVerification,
} from './admin.model'
import { AdminErrorPanel } from './AdminErrorPanel'
import { AdminWhatsappSenderCard } from './AdminWhatsappSenderCard'
import { StoreLogoHeaderCard } from './StoreLogoHeaderCard'
import { StorePaidThroughControl } from './StorePaidThroughControl'
import { StoreReviewPromptCard } from './StoreReviewPromptCard'
import {
  CreditBalanceBadge,
  CreditMeter,
  CustomerCountryCode,
  customerCountriesLabel,
  formatDate,
  formatDateTime,
  formatNextCharge,
  HealthBadge,
  isInstalledPlatform,
  LifecycleBadge,
  PlatformBadge,
  platformLabel,
  StoreContact,
  titleCase,
  UsageMeter,
  hasOwnNumber,
} from './AdminStoreUi'
import { AdminEmptyState, AdminMetricCard, AdminSelect } from './AdminUi'
import { SignalList } from './AdminSignalUi'
import { skipReasonLabel } from './adminSignals'
import {
  useAdminStore,
  useAdminStoreVerifications,
  type AdminStoreVerificationFilters,
} from './useAdminStore'
import { describeVerificationFailure } from './verificationFailure'
import { VerificationResendAction } from './VerificationResendAction'

const verificationStatusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'sent', label: 'Sent' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'read', label: 'Read' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'canceled', label: 'Canceled' },
  { value: 'no_reply', label: 'No reply' },
  { value: 'no_whatsapp', label: 'WhatsApp undeliverable' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'expired', label: 'Expired' },
  { value: 'failed', label: 'Failed' },
]

const milestoneLabels: Record<string, string> = {
  installation_completed: 'Installed',
  onboarding_completed: 'Onboarding completed',
  plan_selected: 'Plan selected',
  test_requested: 'Test message requested',
  test_delivered: 'Test message delivered',
  eligible_real_cod_detected: 'First eligible COD order',
  first_confirmation_delivered: 'First confirmation delivered',
  first_customer_response: 'First customer response',
  first_real_cod_resolved: 'Activated (first order resolved)',
  paid_subscription_activated: 'Paid subscription activated',
  uninstalled: 'Uninstalled',
}

const numberFormat = new Intl.NumberFormat('en')

interface StoreDetailsAdminPageProps {
  integrationId: string
}

export function StoreDetailsAdminPage({
  integrationId,
}: StoreDetailsAdminPageProps) {
  const { locale } = useLocaleInfo()
  const searchParams = useSearchParams()
  const from = searchParams.get('from')
  const backHref = `/${locale}/admin/stores${from ? `?${from}` : ''}`
  const { response, loading, error, refresh } = useAdminStore(integrationId)
  const [revision, setRevision] = useState(0)
  const store = response?.store ?? null

  const refreshAll = () => {
    refresh()
    setRevision((value) => value + 1)
  }

  return (
    <div className="space-y-6" aria-busy={loading}>
      <Link
        href={backHref}
        className="text-primary focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-lg text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        Back to stores
      </Link>

      {loading && !store ? (
        <StoreDetailsSkeleton />
      ) : error && !store ? (
        error.status === 404 ? (
          <AdminEmptyState
            icon={StoreIcon}
            title="Store not found"
            description="This store may have been removed, or the link is incorrect."
            action={
              <Button asChild variant="outline">
                <Link href={backHref}>Back to stores</Link>
              </Button>
            }
          />
        ) : (
          <AdminErrorPanel
            message={error.message}
            requestId={error.requestId}
            onRetry={refresh}
          />
        )
      ) : store && response ? (
        <>
          <StoreHeader
            store={store}
            evaluatedAt={response.evaluated_at}
            loading={loading}
            onRefresh={refreshAll}
          />
          {error && (
            <AdminErrorPanel
              compact
              message={error.message}
              requestId={error.requestId}
              onRetry={refresh}
            />
          )}
          <StoreKpis store={store} />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="grid gap-4 lg:col-span-2 lg:grid-cols-2">
              <ProfileCard store={store} />
              <BillingCard
                store={store}
                integrationId={integrationId}
                onChanged={refreshAll}
              />
              <AutomationCard store={store} />
              <OrderIntakeCard store={store} />
              <AdminWhatsappSenderCard
                orgId={store.org_id}
                whatsapp={store.whatsapp}
                revision={revision}
              />
            </div>
            <LifecycleCard milestones={store.milestones} />
          </div>
          {response.logo_header && (
            <StoreLogoHeaderCard
              // A refresh brings a new switch state; start from it.
              key={response.evaluated_at}
              integrationId={integrationId}
              initial={response.logo_header}
            />
          )}
          {response.review_prompt && (
            <StoreReviewPromptCard
              key={`review-prompt-${response.evaluated_at}`}
              integrationId={integrationId}
              initial={response.review_prompt}
            />
          )}
          <VerificationsSection
            integrationId={integrationId}
            store={store}
            revision={revision}
          />
        </>
      ) : null}
    </div>
  )
}

function StoreDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-24 rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  )
}

function StoreHeader({
  store,
  evaluatedAt,
  loading,
  onRefresh,
}: {
  store: AdminStoreDetail
  evaluatedAt: string
  loading: boolean
  onRefresh: () => void
}) {
  const { locale } = useLocaleInfo()
  const shopUrl =
    store.platform === 'shopify' && store.shop_domain
      ? `https://${store.shop_domain}`
      : null

  return (
    <header className="border-border bg-card rounded-2xl border p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="bg-primary-subtle text-primary grid size-12 shrink-0 place-items-center rounded-xl">
            <StoreIcon className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
              Store details
            </p>
            <h1 className="text-foreground mt-1 truncate text-2xl font-semibold">
              {store.store_name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <PlatformBadge platform={store.platform} />
              <LifecycleBadge status={store.lifecycle_status} />
              <HealthBadge status={store.health.status} />
            </div>
            <p className="text-muted-foreground mt-2 flex min-w-0 items-center gap-1.5 text-xs">
              {shopUrl ? (
                <a
                  href={shopUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="hover:text-primary focus-visible:ring-ring inline-flex min-w-0 items-center gap-1 rounded font-mono hover:underline focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="truncate">{store.shop_domain}</span>
                  <ExternalLink
                    className="size-3 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <span className="truncate font-mono">
                  {store.shop_domain ?? store.source_identity}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
          <span className="text-muted-foreground text-xs">
            Last updated {formatDateTime(evaluatedAt)}
          </span>
          <div className="flex flex-wrap gap-2">
            {store.billing.model === 'credits' && (
              <Button asChild variant="outline">
                <Link
                  href={`/${locale}/admin/standalone-billing/${store.org_id}`}
                >
                  <Wallet aria-hidden="true" />
                  Billing account
                </Link>
              </Button>
            )}
            <Button variant="outline" onClick={onRefresh} disabled={loading}>
              <RefreshCw
                className={cn(loading && 'animate-spin')}
                aria-hidden="true"
              />
              {loading ? 'Refreshing' : 'Refresh'}
            </Button>
          </div>
        </div>
      </div>
      <SignalList store={store} className="mt-5" />
      {store.data_quality.length > 0 && (
        <p className="text-muted-foreground mt-3 text-xs">
          Some milestones are estimated from retained records.
        </p>
      )}
    </header>
  )
}

function StoreKpis({ store }: { store: AdminStoreDetail }) {
  const totals = store.verification_totals
  const confirmed = totals.by_status.confirmed ?? 0
  const canceled = totals.by_status.canceled ?? 0
  // Same definition as the merchant dashboard: confirmed out of sent, capped
  // at 100% because a reply on a row without a recorded send is a data defect.
  const confirmationRate =
    totals.sent > 0
      ? `${Math.round(Math.min(confirmed / totals.sent, 1) * 100)}%`
      : '—'
  const failedRate =
    totals.total_24h > 0
      ? Math.round((totals.failed_24h / totals.total_24h) * 100)
      : 0

  return (
    <section
      aria-label="Key metrics"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <AdminMetricCard
        label="Verifications"
        value={numberFormat.format(totals.total)}
        detail={`${numberFormat.format(totals.test)} test messages excluded`}
        icon={ListChecks}
        tone="blue"
      />
      <AdminMetricCard
        label="Confirmation rate"
        value={confirmationRate}
        detail={`${numberFormat.format(confirmed)} confirmed of ${numberFormat.format(totals.sent)} sent · ${numberFormat.format(canceled)} canceled`}
        icon={CheckCircle2}
        tone="emerald"
      />
      <AdminMetricCard
        label="Failed (24h)"
        value={numberFormat.format(totals.failed_24h)}
        detail={`${failedRate}% of ${numberFormat.format(totals.total_24h)} sent in 24h`}
        icon={CircleAlert}
        tone={totals.failed_24h > 0 ? 'red' : 'neutral'}
      />
      {store.billing.model === 'credits' ? (
        <AdminMetricCard
          label="Balance"
          value={numberFormat.format(store.billing.balance)}
          detail={`messages left, ${numberFormat.format(store.billing.held)} held for sends`}
          icon={Coins}
          tone={
            store.billing.balance_state === 'ok'
              ? 'emerald'
              : store.billing.balance_state === 'low'
                ? 'amber'
                : 'red'
          }
        />
      ) : (
        <AdminMetricCard
          label="Plan usage"
          value={`${store.billing.usage.percent}%`}
          detail={`${numberFormat.format(store.billing.usage.used)} of ${
            store.billing.usage.limit
              ? numberFormat.format(store.billing.usage.limit)
              : 'unknown'
          } this period`}
          icon={Gauge}
          tone={
            store.billing.usage.percent >= 95
              ? 'red'
              : store.billing.usage.percent >= 80
                ? 'amber'
                : 'neutral'
          }
        />
      )}
    </section>
  )
}

function DetailCard({
  title,
  children,
  className,
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'border-border bg-card rounded-2xl border p-5 shadow-xs',
        className
      )}
    >
      <h2 className="text-foreground text-sm font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function DetailList({
  items,
}: {
  items: ReadonlyArray<[string, React.ReactNode]>
}) {
  return (
    <dl className="divide-border divide-y">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0"
        >
          <dt className="text-muted-foreground shrink-0 text-xs">{label}</dt>
          <dd className="text-foreground min-w-0 text-end text-sm font-medium break-words">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function ProfileCard({ store }: { store: AdminStoreDetail }) {
  return (
    <DetailCard title="Store profile">
      <DetailList
        items={[
          ['Organization', store.organization_name],
          ['Contact', <StoreContact key="contact" store={store} />],
          ['Platform', platformLabel(store.platform)],
          ['Country', store.country_code ?? 'Unknown'],
          ['Customer countries', customerCountriesLabel(store) ?? 'Unknown'],
          ['Timezone', store.timezone ?? 'Unknown'],
          [
            isInstalledPlatform(store.platform) ? 'Installed' : 'Created',
            formatDate(store.installed_at),
          ],
          ['Onboarding', titleCase(store.onboarding_status)],
          ['Last activity', formatDateTime(store.last_activity_at)],
          [
            'Last opened Akeed',
            store.last_opened_at
              ? formatDateTime(store.last_opened_at)
              : 'Never',
          ],
          ['Opened (last 30 days)', `${store.opened_days_30} of 30 days`],
        ]}
      />
    </DetailCard>
  )
}

function BillingCard({
  store,
  integrationId,
  onChanged,
}: {
  store: AdminStoreDetail
  integrationId: string
  onChanged: () => void
}) {
  const billing = store.billing
  if (billing.model === 'credits') {
    return (
      <DetailCard title="Billing · Prepaid messages">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-foreground text-2xl font-semibold tabular-nums">
              {numberFormat.format(billing.balance)}
            </p>
            <p className="text-muted-foreground text-xs">
              messages left · 1 message = EGP 1
            </p>
          </div>
          <CreditBalanceBadge state={billing.balance_state} />
        </div>
        <div className="mb-4">
          <CreditMeter usage={billing.usage} />
        </div>
        <DetailList
          items={[
            ['Account status', titleCase(billing.account_status)],
            ['Held for sends', numberFormat.format(billing.held)],
            [
              'Debt',
              billing.debt > 0 ? (
                <span className="text-destructive-subtle-foreground">
                  {numberFormat.format(billing.debt)}
                </span>
              ) : (
                'None'
              ),
            ],
          ]}
        />
      </DetailCard>
    )
  }
  return (
    <DetailCard title="Billing · Plan">
      {billing.usage.pools && hasOwnNumber(store) ? (
        <div className="mb-4 space-y-3">
          {(
            [
              ['Akeed pool', billing.usage.pools.akeed],
              ['Own-number pool', billing.usage.pools.ownNumber],
            ] as const
          ).map(([label, pool]) => (
            <div key={label}>
              <p className="text-muted-foreground mb-1 text-xs">{label}</p>
              <UsageMeter
                usage={{
                  ...pool,
                  percent:
                    pool.limit > 0
                      ? Math.round((pool.used / pool.limit) * 100)
                      : 0,
                }}
              />
            </div>
          ))}
          <p className="text-muted-foreground text-xs">
            Persisted charges by pool for this period; the sender does not
            decide which pool paid.
          </p>
        </div>
      ) : (
        <div className="mb-4">
          <UsageMeter usage={billing.usage} />
          <p className="text-muted-foreground mt-1.5 text-xs">
            {numberFormat.format(billing.usage.remaining)} verifications
            remaining this period
          </p>
        </div>
      )}
      <DetailList
        items={[
          ['Plan', titleCase(billing.plan)],
          ['Subscription', titleCase(billing.subscription_status)],
          ['Billing activated', formatDate(store.billing_activated_at)],
          ['Next charge', formatNextCharge(store.next_charge_at)],
          ...reinstallRows(store),
        ]}
      />
      <StorePaidThroughControl
        integrationId={integrationId}
        paidThroughAt={store.paid_through_at}
        onCleared={onChanged}
      />
    </DetailCard>
  )
}

function OnOff({ enabled, detail }: { enabled?: boolean; detail?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          'size-1.5 rounded-full',
          enabled ? 'bg-primary' : 'bg-input'
        )}
        aria-hidden="true"
      />
      {enabled === undefined ? 'Unknown' : enabled ? 'On' : 'Off'}
      {enabled && detail && (
        <span className="text-muted-foreground font-normal">· {detail}</span>
      )}
    </span>
  )
}

function minutesLabel(minutes: number) {
  if (minutes <= 0) return 'Immediately'
  if (minutes % 60 === 0) return `${minutes / 60}h`
  return `${minutes} min`
}

function AutomationCard({ store }: { store: AdminStoreDetail }) {
  const t = useTranslations('adminCommon.storeDetails')
  const settings = store.settings
  return (
    <DetailCard title="Automation">
      <DetailList
        items={[
          [
            'Auto-confirmation',
            <OnOff key="auto" enabled={store.auto_confirmation_enabled} />,
          ],
          [
            'Follow-up',
            <OnOff
              key="follow"
              enabled={settings.follow_up_enabled}
              detail={`after ${minutesLabel(settings.follow_up_delay_minutes)}`}
            />,
          ],
          [
            'Escalation',
            <OnOff key="escalation" enabled={settings.escalation_enabled} />,
          ],
          [
            'Auto-cancellation',
            <OnOff key="cancel" enabled={settings.auto_cancel_enabled} />,
          ],
          [
            'Thank-you messages',
            <OnOff key="thanks" enabled={settings.acknowledgment_enabled} />,
          ],
          [
            t('shippingNotifications'),
            <OnOff
              key="shipping"
              enabled={settings.shipping_notifications_enabled}
            />,
          ],
          [
            'Quiet hours',
            <OnOff
              key="quiet"
              enabled={settings.quiet_hours_enabled}
              detail={
                settings.quiet_hours_start && settings.quiet_hours_end
                  ? `${settings.quiet_hours_start}–${settings.quiet_hours_end}`
                  : undefined
              }
            />,
          ],
          ['Send delay', minutesLabel(settings.send_delay_minutes)],
          ['Message language', titleCase(settings.default_language)],
          ['Test message', titleCase(store.test_message_status)],
        ]}
      />
    </DetailCard>
  )
}

/** The plan a reinstalled store lost, and whether it has one again. */
function reinstallRows(
  store: AdminStoreDetail
): Array<[string, React.ReactNode]> {
  const reinstall = store.reinstall
  if (!reinstall) return []
  return [
    [
      'Before reinstall',
      [
        reinstall.previous_plan
          ? titleCase(reinstall.previous_plan)
          : 'No plan',
        reinstall.lost_at && `lost ${formatDateTime(reinstall.lost_at)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    [
      'Now',
      reinstall.has_active_plan ? (
        'Active plan'
      ) : (
        <span className="text-destructive">No active plan</span>
      ),
    ],
  ]
}

const intakeDay = (day: string) =>
  new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`))

/** A day where nearly every order was skipped stands out. */
const mostlySkipped = (day: { received: number; skipped: number }) =>
  day.received >= 5 && day.skipped / day.received >= 0.9

function OrderIntakeCard({ store }: { store: AdminStoreDetail }) {
  const intake = store.order_intake
  const days = intake?.days ?? []
  const received = days.reduce((sum, day) => sum + day.received, 0)
  return (
    <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-foreground text-sm font-semibold">Order intake</h2>
        {intake && (
          <span className="text-muted-foreground text-xs">
            Last 7 days · {intake.time_zone}
          </span>
        )}
      </div>
      {!intake ? (
        <p className="text-muted-foreground mt-4 text-sm">Unknown</p>
      ) : received === 0 ? (
        <p className="text-muted-foreground mt-4 text-sm">
          No orders received in the last 7 days.
        </p>
      ) : (
        <>
          <table className="mt-4 w-full text-sm">
            <thead className="text-muted-foreground text-xs">
              <tr>
                <th scope="col" className="pb-2 text-start font-medium">
                  Day
                </th>
                <th scope="col" className="pb-2 text-end font-medium">
                  Received
                </th>
                <th scope="col" className="pb-2 text-end font-medium">
                  Eligible
                </th>
                <th scope="col" className="pb-2 text-end font-medium">
                  Skipped
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {days.map((day) => (
                <tr key={day.day}>
                  <th
                    scope="row"
                    className="text-foreground/80 py-1.5 pe-3 text-start text-xs font-normal"
                  >
                    {intakeDay(day.day)}
                  </th>
                  <td className="text-foreground py-1.5 text-end tabular-nums">
                    {numberFormat.format(day.received)}
                  </td>
                  <td className="text-foreground py-1.5 text-end tabular-nums">
                    {numberFormat.format(day.eligible)}
                  </td>
                  <td
                    className={cn(
                      'py-1.5 text-end tabular-nums',
                      mostlySkipped(day)
                        ? 'text-destructive font-semibold'
                        : 'text-foreground'
                    )}
                  >
                    {numberFormat.format(day.skipped)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-border mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground text-xs">Skip reasons</p>
              {intake.skip_reasons.length === 0 ? (
                <p className="text-foreground mt-2 text-sm">None</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {intake.skip_reasons.map((entry) => (
                    <li
                      key={entry.reason}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="text-foreground first-letter:uppercase">
                        {skipReasonLabel(entry.reason)}
                      </span>
                      <span className="text-foreground tabular-nums">
                        {numberFormat.format(entry.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Payment methods</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {intake.payment_methods.map((entry) => (
                  <li
                    key={entry.name}
                    dir="auto"
                    className="border-border bg-muted text-foreground inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium"
                  >
                    {entry.name}
                    <span className="text-muted-foreground tabular-nums">
                      {numberFormat.format(entry.count)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function LifecycleCard({ milestones }: { milestones: AdminStoreMilestone[] }) {
  const visible = milestones.filter(
    (milestone) => milestone.key !== 'uninstalled' || milestone.at
  )
  return (
    <DetailCard title="Lifecycle timeline">
      <ol className="relative space-y-4">
        {visible.map((milestone, index) => {
          const reached = Boolean(milestone.at)
          return (
            <li key={milestone.key} className="relative flex gap-3">
              {index < visible.length - 1 && (
                <span
                  className={cn(
                    'absolute start-[7px] top-5 -bottom-4 w-px',
                    reached ? 'bg-primary-border' : 'bg-border'
                  )}
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  'relative mt-1 size-3.5 shrink-0 rounded-full border-2',
                  reached
                    ? milestone.key === 'uninstalled'
                      ? 'border-muted-foreground bg-muted-foreground'
                      : 'border-primary bg-primary'
                    : 'border-input bg-card'
                )}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p
                  className={cn(
                    'text-sm',
                    reached
                      ? 'text-foreground font-medium'
                      : 'text-muted-foreground'
                  )}
                >
                  {milestoneLabels[milestone.key] ?? titleCase(milestone.key)}
                </p>
                <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                  {reached ? formatDateTime(milestone.at) : 'Not reached'}
                  {milestone.estimated && (
                    <Badge
                      variant="outline"
                      className="border-warning-border bg-warning-subtle text-warning-subtle-foreground px-1.5 py-0 text-[10px]"
                    >
                      Estimated
                    </Badge>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </DetailCard>
  )
}

const statusTones: Record<string, string> = {
  confirmed: 'border-primary-border bg-primary-subtle text-primary',
  canceled:
    'border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground',
  failed:
    'border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground',
  expired:
    'border-warning-border bg-warning-subtle text-warning-subtle-foreground',
  no_reply:
    'border-warning-border bg-warning-subtle text-warning-subtle-foreground',
  pending: 'border-border bg-muted/50 text-foreground/80',
  sent: 'border-info-border bg-info-subtle text-info-subtle-foreground',
  delivered: 'border-info-border bg-info-subtle text-info-subtle-foreground',
  read: 'border-info-border bg-info-subtle text-info-subtle-foreground',
}

function VerificationStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'whitespace-nowrap',
        statusTones[status] ?? 'border-border bg-muted/50 text-foreground/80'
      )}
    >
      {titleCase(status)}
    </Badge>
  )
}

function formatAmount(verification: AdminStoreVerification) {
  if (verification.total_price === null) return '—'
  const amount = Number(verification.total_price)
  if (!Number.isFinite(amount)) return verification.total_price
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: verification.currency ?? 'SAR',
    }).format(amount)
  } catch {
    return `${numberFormat.format(amount)} ${verification.currency ?? ''}`.trim()
  }
}

function latestUpdate(verification: AdminStoreVerification) {
  const candidates = [
    verification.confirmed_at,
    verification.canceled_at,
    verification.expired_at,
    verification.no_reply_at,
    verification.follow_up_sent_at,
    verification.read_at,
    verification.delivered_at,
    verification.last_sent_at,
  ].filter((value): value is string => Boolean(value))
  return candidates.sort().at(-1) ?? verification.updated_at
}

function VerificationsSection({
  integrationId,
  store,
  revision,
}: {
  integrationId: string
  store: AdminStoreDetail
  revision: number
}) {
  const [filters, setFilters] = useState<AdminStoreVerificationFilters>({
    status: '',
    includeTest: false,
  })
  const {
    response,
    loading,
    loadingMore,
    error,
    paginationError,
    reload,
    loadMore,
  } = useAdminStoreVerifications(integrationId, filters, revision)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const hasFilters = filters.status !== '' || filters.includeTest

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <section
      aria-labelledby="store-verifications-heading"
      className="border-border bg-card rounded-2xl border shadow-xs"
    >
      <div className="border-border flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2
            id="store-verifications-heading"
            className="text-foreground text-sm font-semibold"
          >
            Verifications
          </h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {response
              ? `${numberFormat.format(response.total_count)} matching · customer phones are masked`
              : 'Customer phones are masked'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {loading && response && (
            <Loader2
              className="text-muted-foreground/70 size-4 animate-spin"
              aria-label="Updating"
            />
          )}
          <label className="border-border text-foreground/80 hover:border-input inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={filters.includeTest}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  includeTest: event.target.checked,
                }))
              }
            />
            <FlaskConical
              className="text-muted-foreground/70 size-4"
              aria-hidden="true"
            />
            Include test orders
          </label>
          <AdminSelect
            label="Verification status"
            hideLabel
            className="w-44"
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value,
              }))
            }
            options={verificationStatusOptions}
          />
        </div>
      </div>

      {error && response && (
        <div className="p-4">
          <AdminErrorPanel
            compact
            message={error.message}
            requestId={error.requestId}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {loading && !response ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : error && !response ? (
        <div className="p-4">
          <AdminErrorPanel
            message={error.message}
            requestId={error.requestId}
            onRetry={() => void reload()}
          />
        </div>
      ) : response && response.data.length === 0 ? (
        <div className="p-4">
          <AdminEmptyState
            icon={ListChecks}
            title={
              hasFilters
                ? 'No verifications match these filters'
                : 'No verifications yet'
            }
            description={
              hasFilters
                ? 'Change the status or include test orders to broaden the results.'
                : `Verifications will appear once ${store.store_name} receives eligible COD orders.`
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => setFilters({ status: '', includeTest: false })}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : response ? (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="bg-card w-full min-w-[960px] text-start text-sm">
              <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs font-semibold tracking-wide uppercase">
                <tr>
                  <th className="px-4 py-3 text-start">Order</th>
                  <th className="px-4 py-3 text-start">Customer</th>
                  <th className="px-4 py-3 text-end">Amount</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-end">Attempts</th>
                  <th className="px-4 py-3 text-start">Created</th>
                  <th className="px-4 py-3 text-start">Last update</th>
                  <th className="w-12 px-3 py-3">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {response.data.map((verification) => {
                  const isExpanded = expanded.has(verification.id)
                  const detailId = `verification-${verification.id}`
                  const failure = describeVerificationFailure(verification)
                  return (
                    <Fragment key={verification.id}>
                      <tr
                        className={cn(
                          'hover:bg-muted/40 align-middle transition-colors',
                          isExpanded && 'bg-muted/40'
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-foreground font-medium">
                              {verification.order_number ??
                                verification.external_order_id}
                            </span>
                            {verification.is_test && <TestBadge />}
                          </div>
                        </td>
                        <td className="max-w-56 px-4 py-3">
                          <p className="text-foreground truncate">
                            {verification.customer_name ?? 'Unknown'}
                          </p>
                          <p
                            className="text-muted-foreground mt-0.5 font-mono text-xs"
                            dir="ltr"
                          >
                            <CustomerCountryCode
                              code={verification.customer_country}
                            />
                            {verification.customer_phone_masked || '—'}
                          </p>
                        </td>
                        <td className="text-foreground px-4 py-3 text-end font-medium whitespace-nowrap tabular-nums">
                          {formatAmount(verification)}
                        </td>
                        <td className="max-w-80 px-4 py-3">
                          <div className="flex items-center gap-2">
                            <VerificationStatusBadge
                              status={verification.status}
                            />
                            {failure && (
                              <span
                                className="text-destructive-subtle-foreground min-w-0 truncate text-xs"
                                title={failure.detail}
                              >
                                {failure.label}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="text-foreground/80 px-4 py-3 text-end tabular-nums">
                          {verification.attempts}
                        </td>
                        <td className="text-foreground/70 px-4 py-3 text-xs whitespace-nowrap">
                          {formatDateTime(verification.created_at)}
                        </td>
                        <td className="text-foreground/70 px-4 py-3 text-xs whitespace-nowrap">
                          {formatDateTime(latestUpdate(verification))}
                        </td>
                        <td className="px-3 py-3 text-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => toggle(verification.id)}
                            aria-expanded={isExpanded}
                            aria-controls={detailId}
                            aria-label={`${isExpanded ? 'Hide' : 'Show'} details for order ${verification.order_number ?? verification.external_order_id}`}
                          >
                            <ChevronRight
                              className={cn(
                                'transition-transform rtl:rotate-180',
                                isExpanded && 'rotate-90 rtl:rotate-90'
                              )}
                            />
                          </Button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr id={detailId}>
                          <td colSpan={8} className="bg-muted/50 px-5 py-4">
                            <VerificationDetails
                              verification={verification}
                              onResent={reload}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          <ul className="divide-border divide-y md:hidden">
            {response.data.map((verification) => {
              const isExpanded = expanded.has(verification.id)
              const detailId = `mobile-verification-${verification.id}`
              const failure = describeVerificationFailure(verification)
              return (
                <li key={verification.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-foreground truncate font-medium">
                          {verification.order_number ??
                            verification.external_order_id}
                        </p>
                        {verification.is_test && <TestBadge />}
                      </div>
                      <p className="text-muted-foreground mt-0.5 truncate text-xs">
                        {verification.customer_name ?? 'Unknown'} ·{' '}
                        <span className="font-mono" dir="ltr">
                          <CustomerCountryCode
                            code={verification.customer_country}
                          />
                          {verification.customer_phone_masked || '—'}
                        </span>
                      </p>
                    </div>
                    <VerificationStatusBadge status={verification.status} />
                  </div>
                  {failure && (
                    <p className="text-destructive-subtle-foreground mt-2 text-xs">
                      {failure.label}
                    </p>
                  )}
                  <div className="text-foreground/70 mt-3 flex items-center justify-between text-xs">
                    <span className="text-foreground font-medium tabular-nums">
                      {formatAmount(verification)}
                    </span>
                    <span>{formatDateTime(verification.created_at)}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full justify-between px-1"
                    onClick={() => toggle(verification.id)}
                    aria-expanded={isExpanded}
                    aria-controls={detailId}
                  >
                    {isExpanded ? 'Hide timeline' : 'View timeline'}
                    <ChevronRight
                      className={cn(
                        'transition-transform',
                        isExpanded && 'rotate-90'
                      )}
                    />
                  </Button>
                  {isExpanded && (
                    <div
                      id={detailId}
                      className="bg-muted/50 mt-2 rounded-lg p-3"
                    >
                      <VerificationDetails
                        verification={verification}
                        onResent={reload}
                      />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="border-border flex flex-col items-center gap-3 border-t p-4 sm:flex-row sm:justify-between">
            <p className="text-muted-foreground text-xs">
              Showing {numberFormat.format(response.data.length)} of{' '}
              {numberFormat.format(response.total_count)}
            </p>
            {response.next_cursor && (
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore && <Loader2 className="animate-spin" />}
                {loadingMore ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </div>
          {paginationError && (
            <div className="px-4 pb-4">
              <AdminErrorPanel
                compact
                message={paginationError.message}
                requestId={paginationError.requestId}
                onRetry={() => void loadMore()}
              />
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}

function TestBadge() {
  return (
    <Badge
      variant="outline"
      className="border-info-border bg-info-subtle text-info-subtle-foreground px-1.5 py-0 text-[10px]"
    >
      Test
    </Badge>
  )
}

function VerificationDetails({
  verification,
  onResent,
}: {
  verification: AdminStoreVerification
  onResent: () => void
}) {
  const timeline: Array<[string, string | null]> = [
    ['Created', verification.created_at],
    ['Last sent', verification.last_sent_at],
    ['Delivered', verification.delivered_at],
    ['Read', verification.read_at],
    ['Follow-up sent', verification.follow_up_sent_at],
    ['Confirmed', verification.confirmed_at],
    ['Canceled', verification.canceled_at],
    ['No reply', verification.no_reply_at],
    ['Expired', verification.expired_at],
  ]
  const reached = timeline.filter(([, value]) => value)
  const facts: Array<[string, string]> = [
    ['External order ID', verification.external_order_id],
    [
      'Customer country',
      countryName(verification.customer_country) ?? 'Unknown',
    ],
    ['Template', verification.template_name ?? 'Unknown'],
    ['Language', verification.language_code?.toUpperCase() ?? 'Unknown'],
    [
      'Attempts',
      `${verification.attempts} sends · ${verification.follow_up_attempts} follow-ups`,
    ],
  ]
  if (verification.cancellation_source)
    facts.push(['Canceled by', titleCase(verification.cancellation_source)])
  const failure = describeVerificationFailure(verification)
  if (verification.reason && !failure)
    facts.push(['Reason', titleCase(verification.reason)])

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Timeline
        </h3>
        <ol className="mt-2 space-y-1.5">
          {reached.map(([label, value]) => (
            <li
              key={label}
              className="flex items-center justify-between gap-4 text-sm"
            >
              <span className="text-foreground/70">{label}</span>
              <span className="text-foreground text-xs tabular-nums">
                {formatDateTime(value)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Message
        </h3>
        <dl className="mt-2 space-y-1.5">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 text-sm"
            >
              <dt className="text-foreground/70">{label}</dt>
              <dd className="text-foreground min-w-0 truncate text-end">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <VerificationShippingDetails shipping={verification.shipping} />
      {failure && (
        <div className="md:col-span-2">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Why it failed
          </h3>
          <p className="text-foreground mt-2 text-sm font-medium">
            {failure.label}
          </p>
          <p className="text-foreground/70 mt-1 text-sm break-words">
            {failure.detail}
          </p>
          <VerificationResendAction
            verification={verification}
            onResent={onResent}
          />
        </div>
      )}
      {!failure && verification.resend_dispatch_id && (
        <div className="md:col-span-2">
          <VerificationResendAction
            verification={verification}
            onResent={onResent}
          />
        </div>
      )}
    </div>
  )
}

function VerificationShippingDetails({
  shipping,
}: {
  shipping: AdminStoreVerification['shipping']
}) {
  const t = useTranslations('dashboard.shipping.details')
  const tAdmin = useTranslations('adminCommon.storeDetails')
  const message = useShippingMessageStatus(shipping)
  if (!message?.kind) return null

  const items: Array<[string, React.ReactNode]> = [
    [
      t('statusLabel'),
      <StatusBadge key="status" kind={message.kind} icon={false}>
        {message.status}
      </StatusBadge>,
    ],
  ]
  if (message.reply) items.push([t('reply'), message.reply])
  if (message.reason) items.push([tAdmin('shippingReason'), message.reason])

  return (
    <section className="border-border border-t pt-3 md:col-span-2">
      <h3 className="text-foreground mb-2 text-sm font-semibold">
        {t('title')}
      </h3>
      <DetailList items={items} />
    </section>
  )
}
