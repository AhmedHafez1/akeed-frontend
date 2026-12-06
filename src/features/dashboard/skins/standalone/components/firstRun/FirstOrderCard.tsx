'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Package, Upload, Wallet } from 'lucide-react'
import { useBillingSummary, useCreditMoney } from '@/features/billing'
import {
  importModalPath,
  useBulkImportAvailability,
} from '@/features/order-imports'
import {
  ExistingEasyOrdersAction,
  ManualOrderAction,
  useDashboardOrderActions,
} from '@/features/orders'
import { formatBalance } from '@/shared/lib/balanceMoney'
import { withLocale, type SupportedLocale } from '@/shared/lib/locale'
import { cn } from '@/shared/lib/utils'
import { Button, InfoHint, akCard } from '@/shared/ui'

interface FirstOrderCardProps {
  /** Shown above the title, e.g. the skipped-test reminder. */
  banner?: ReactNode
}

/**
 * First-order actions follow the account's source. Standalone creation needs
 * credits. EasyOrders lookup remains available at a zero balance.
 */
export function FirstOrderCard({ banner }: FirstOrderCardProps) {
  const t = useTranslations('dashboard.firstRun.firstOrder')
  const tImport = useTranslations('orderImport.entry')
  const tEasyOrders = useTranslations('existingEasyOrders')
  const locale = useLocale() as SupportedLocale
  const { summary } = useBillingSummary()
  const money = useCreditMoney()
  const orderActions = useDashboardOrderActions()
  const canImport = useBulkImportAvailability() === 'enabled'
  const isOutOfCredits = summary?.availableCredits === 0
  const messagePrice = formatBalance(
    summary?.price.akeedMessagePriceMinor ??
      summary?.price.messagePriceMinor ??
      money.toMinor(2),
    money.currency,
    locale
  )

  return (
    <section
      aria-labelledby="first-order-title"
      className={cn(akCard, 'space-y-6 p-5 text-start sm:p-8')}
    >
      {banner}

      <header className="flex items-center gap-1">
        <h2 id="first-order-title" className="text-ink text-h3 font-bold">
          {t('title')}
        </h2>
        <InfoHint
          label={t('title')}
          content={t('subtitle', { price: messagePrice })}
        />
      </header>

      {isOutOfCredits ? (
        <div
          role="status"
          className="border-ak-warning-line bg-ak-warning-soft rounded-panel flex flex-col gap-3 border p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <Wallet
              aria-hidden="true"
              className="text-ak-warning mt-0.5 size-5 shrink-0"
            />
            <div className="space-y-0.5">
              <p className="text-ink font-semibold">
                {t('zeroBalance.title', { count: money.format(0) })}
              </p>
              <p className="text-ink-muted text-sm">{t('zeroBalance.body')}</p>
            </div>
          </div>
          <Button asChild className="shrink-0 font-semibold">
            <Link href={withLocale('/billing', locale)}>
              {t('zeroBalance.action')}
            </Link>
          </Button>
        </div>
      ) : null}
      {orderActions.easyOrders && (
        <div className="border-brand-line bg-brand-soft rounded-panel space-y-3 border p-5 sm:p-6">
          <p className="text-ink-muted text-sm">
            {tEasyOrders('firstOrderHint')}
          </p>
          <ExistingEasyOrdersAction variant="tile" />
        </div>
      )}
      {!isOutOfCredits && orderActions.standalone && (
        <div className={cn('grid gap-4', canImport && 'sm:grid-cols-2')}>
          <div className="border-brand-line bg-brand-soft rounded-panel flex flex-col gap-3 border p-5 sm:p-6">
            <Package aria-hidden="true" className="text-brand-ink size-7" />
            <div className="flex flex-1 items-start gap-1">
              <h3 className="text-ink text-lg font-bold">
                {t('manual.title')}
              </h3>
              <InfoHint label={t('manual.title')} content={t('manual.body')} />
            </div>
            <ManualOrderAction variant="tile" />
          </div>

          {canImport && (
            <div className="border-line bg-card rounded-panel flex flex-col gap-3 border p-5 sm:p-6">
              <Upload aria-hidden="true" className="text-ink-muted size-7" />
              <div className="flex flex-1 items-start gap-1">
                <h3 className="text-ink text-lg font-bold">
                  {t('file.title')}
                </h3>
                <InfoHint label={t('file.title')} content={t('file.body')} />
              </div>
              <Button
                asChild
                variant="outline"
                className="h-11 w-full gap-2 text-base font-semibold"
              >
                <Link href={withLocale(importModalPath('new'), locale)}>
                  <Upload aria-hidden="true" />
                  {tImport('newImport')}
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
