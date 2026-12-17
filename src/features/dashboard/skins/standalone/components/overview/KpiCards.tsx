'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { Activity, CheckCheck, Package, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { cn } from '@/shared/lib/utils'
import { akCard } from '@/shared/ui'
import { useKpiDetails } from '@/features/dashboard/domain/useKpiDetails'
import {
  formatCount,
  formatPercent,
} from '@/features/dashboard/lib/orderDisplay'
import type { DashboardOverview } from '@/features/dashboard/model/dashboard.model'
import { MoneySavedCard } from './MoneySavedCard'

/**
 * One number and one short detail under a small label. With `href` the whole
 * card opens the matching confirmations list.
 */
function KpiCard({
  icon: Icon,
  label,
  value,
  detail,
  href,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail?: ReactNode
  href?: string
}) {
  const body = (
    <>
      <h2 className="text-ak-body text-ink-muted flex items-center gap-2">
        <Icon aria-hidden="true" className="text-brand size-4.5 shrink-0" />
        <span className="truncate">{label}</span>
      </h2>
      <div className="mt-3 flex min-w-0 items-end gap-4">
        <p className="text-ak-kpi text-ink shrink-0 tabular-nums">
          <bdi>{value}</bdi>
        </p>
      </div>
      {detail && (
        <p className="text-ak-caption text-ink-muted mt-2">{detail}</p>
      )}
    </>
  )
  const frame = cn(akCard, 'block px-6 py-5')

  return href ? (
    <Link
      href={href}
      className={cn(
        frame,
        'ak-focus hover:border-line-strong transition-colors'
      )}
    >
      {body}
    </Link>
  ) : (
    <section className={frame}>{body}</section>
  )
}

/**
 * The numbers a merchant cares about, in equal columns: two on a tablet,
 * four on a wide screen. Money saved is absent on older payloads.
 */
export function KpiCards({
  kpis,
  savings,
  canEditSavings = false,
  confirmedHref,
  canceledHref,
}: {
  kpis: DashboardOverview['kpis']
  savings?: DashboardOverview['savings']
  canEditSavings?: boolean
  confirmedHref?: string
  canceledHref?: string
}) {
  const t = useTranslations('dashboard.standalone.kpis')
  const { locale } = useLocaleInfo()
  const details = useKpiDetails(kpis, { compact: true })

  return (
    <div
      className={cn(
        'grid gap-4',
        savings ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'
      )}
    >
      <KpiCard
        icon={CheckCheck}
        label={t('confirmed')}
        value={formatCount(kpis.confirmed.count, locale)}
        detail={details.confirmed}
        href={confirmedHref}
      />
      <KpiCard
        icon={Package}
        label={t('canceled')}
        value={formatCount(kpis.canceled_before_shipping.count, locale)}
        detail={details.canceled}
        href={canceledHref}
      />
      <KpiCard
        icon={Activity}
        label={t('rate')}
        value={formatPercent(kpis.confirmation_rate.rate, locale)}
        detail={details.rate}
      />
      {savings && <MoneySavedCard savings={savings} canEdit={canEditSavings} />}
    </div>
  )
}
