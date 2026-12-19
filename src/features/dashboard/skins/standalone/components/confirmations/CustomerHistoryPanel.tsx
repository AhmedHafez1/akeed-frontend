'use client'

import { useTranslations } from 'next-intl'
import { useCustomerRecordView } from '@/features/dashboard/domain/useCustomerRecordView'
import type { CustomerHistory } from '@/features/dashboard/model/dashboard.model'

export function CustomerHistoryPanel({
  history,
}: {
  history?: CustomerHistory | null
}) {
  const t = useTranslations('dashboard.confirmations.customer')
  const view = useCustomerRecordView(history)
  if (!view) return null
  return (
    <section
      aria-labelledby="customer-history-title"
      className="border-border rounded-xl border px-4 py-3"
    >
      <h3
        id="customer-history-title"
        className="text-foreground text-sm font-semibold"
      >
        {t('heading')}
      </h3>
      <p className="text-foreground mt-1 text-lg font-semibold tabular-nums">
        {view.headline}
      </p>
      {view.otherStores && (
        <p className="text-muted-foreground mt-1 text-sm">{view.otherStores}</p>
      )}
    </section>
  )
}
