'use client'

import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { formatCount } from '../lib/orderDisplay'
import type { CustomerHistory } from '../model/dashboard.model'
import { resolveCustomerRecord } from './customerRecord'

/** Keep the tooltip and details identical in both dashboard skins. */
export function useCustomerRecordView(
  history: CustomerHistory | null | undefined
) {
  const t = useTranslations('dashboard.confirmations.customer')
  const { locale } = useLocaleInfo()
  const record = resolveCustomerRecord(history)
  if (!record) return null

  const headline = t('headline', {
    confirmed: formatCount(record.confirmed, locale),
    total: formatCount(record.total, locale),
    n: record.total,
  })
  const otherStores =
    record.otherStores > 0
      ? t('otherStores', {
          stores: formatCount(record.otherStores, locale),
          s: record.otherStores,
        })
      : null

  return {
    kind: record.kind,
    label: record.kind ? t(record.kind) : null,
    headline,
    otherStores,
    summary: otherStores ? [headline, otherStores].join('\n') : headline,
  }
}
