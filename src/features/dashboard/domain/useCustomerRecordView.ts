'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { formatCount } from '../lib/orderDisplay'
import type { CustomerHistory } from '../model/dashboard.model'
import {
  isMarkedInList,
  resolveCustomerRecord,
  type CustomerRecordKind,
} from './customerRecord'

/** One part of the breakdown bar and its legend. */
export interface CustomerRecordPart {
  key: 'confirmed' | 'canceled' | 'noReply'
  label: string
  /** The count as shown. */
  count: string
  /** Share of all other orders, 0–100, for the bar. */
  percent: number
}

export interface CustomerRecordView {
  kind: CustomerRecordKind
  /** The verdict: "High risk", "Trusted", "New customer", "Returning customer". */
  label: string
  /** Whether a list row shows the verdict as a badge. */
  showInList: boolean
  /**
   * "Confirmed 3 of 7 other orders", with the first part passed through
   * `strong`; null when no other order has an outcome yet.
   */
  headline: ((strong: (chunks: ReactNode) => ReactNode) => ReactNode) | null
  /** The headline as plain text, for a tooltip or screen reader. */
  headlineText: string | null
  /** Confirmed, canceled and no reply, in that order; empty with no headline. */
  parts: CustomerRecordPart[]
  /** A short line for a customer with nothing to break down. */
  hint: string | null
  /** "Includes orders at 2 other Akeed stores", or null for this store only. */
  otherStores: string | null
  /** Everything above in one line, for a row badge's tooltip. */
  summary: string
}

/** A customer's track record worded once for both skins. */
export function useCustomerRecordView(
  history: CustomerHistory | null | undefined
): CustomerRecordView | null {
  const t = useTranslations('dashboard.confirmations.customer')
  const { locale } = useLocaleInfo()
  const record = resolveCustomerRecord(history)
  if (!record) return null

  const orders = {
    orders: formatCount(record.otherOrders, locale),
    n: record.otherOrders,
  }
  const decided = record.confirmed + record.unconfirmed
  const headlineValues = {
    ...orders,
    confirmed: formatCount(record.confirmed, locale),
  }
  const percent = (count: number) =>
    record.otherOrders > 0 ? (count / record.otherOrders) * 100 : 0

  const headlineText =
    decided > 0
      ? t.markup('headline', { ...headlineValues, strong: (chunks) => chunks })
      : null
  const hint =
    record.kind === 'new'
      ? t('newHint')
      : decided === 0
        ? t('pendingHint', orders)
        : null
  const otherStores =
    record.otherStores > 0
      ? t('otherStores', {
          stores: formatCount(record.otherStores, locale),
          s: record.otherStores,
        })
      : null

  return {
    kind: record.kind,
    label: t(record.kind),
    showInList: isMarkedInList(record.kind),
    headline:
      decided > 0
        ? (strong) => t.rich('headline', { ...headlineValues, strong })
        : null,
    headlineText,
    parts:
      decided > 0
        ? [
            {
              key: 'confirmed',
              label: t('confirmed'),
              count: formatCount(record.confirmed, locale),
              percent: percent(record.confirmed),
            },
            {
              key: 'canceled',
              label: t('canceled'),
              count: formatCount(record.canceled, locale),
              percent: percent(record.canceled),
            },
            {
              key: 'noReply',
              label: t('noReply'),
              count: formatCount(record.noReply, locale),
              percent: percent(record.noReply),
            },
          ]
        : [],
    hint,
    otherStores,
    summary: [headlineText ?? hint, otherStores].filter(Boolean).join(' · '),
  }
}
