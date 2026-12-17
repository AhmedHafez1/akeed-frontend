import type { ReactNode } from 'react'
import { BlockStack, Card, InlineGrid, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { useKpiDetails } from '../../../../domain/useKpiDetails'
import { formatCount, formatPercent } from '../../../../lib/orderDisplay'
import type { DashboardOverview } from '../../../../model/dashboard.model'
import { MoneySavedCard } from './MoneySavedCard'

function KpiCard({
  title,
  value,
  detail,
}: {
  title: string
  value: string
  detail?: ReactNode
}) {
  return (
    <Card>
      <BlockStack gap="200">
        <Text as="h2" variant="bodyMd" tone="subdued">
          {title}
        </Text>
        <Text as="p" variant="heading2xl">
          <bdi dir="ltr">{value}</bdi>
        </Text>
        {detail && (
          <Text as="p" variant="bodySm" tone="subdued">
            {detail}
          </Text>
        )}
      </BlockStack>
    </Card>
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
}: {
  kpis: DashboardOverview['kpis']
  savings?: DashboardOverview['savings']
  canEditSavings?: boolean
}) {
  const t = useTranslations('dashboard.overview.kpis')
  const { locale } = useLocaleInfo()
  const details = useKpiDetails(kpis)

  return (
    <InlineGrid
      columns={savings ? { xs: 1, md: 2, xl: 4 } : { xs: 1, md: 3 }}
      gap="400"
    >
      <KpiCard
        title={t('confirmed.title')}
        value={formatCount(kpis.confirmed.count, locale)}
        detail={details.confirmed}
      />
      <KpiCard
        title={t('canceled.title')}
        value={formatCount(kpis.canceled_before_shipping.count, locale)}
        detail={details.canceled}
      />
      <KpiCard
        title={t('rate.title')}
        value={formatPercent(kpis.confirmation_rate.rate, locale)}
        detail={details.rate}
      />
      {savings && <MoneySavedCard savings={savings} canEdit={canEditSavings} />}
    </InlineGrid>
  )
}
