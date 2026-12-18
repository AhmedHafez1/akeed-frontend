'use client'

import { Store } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/shared/lib/utils'
import { StatusBadge, type StatusBadgeKind } from '@/shared/ui/status-badge'
import {
  useCustomerRecordView,
  type CustomerRecordPart,
} from '@/features/dashboard/domain/useCustomerRecordView'
import type { CustomerRecordKind } from '@/features/dashboard/domain/customerRecord'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'

const BADGE_KIND: Record<CustomerRecordKind, StatusBadgeKind> = {
  risk: 'failed',
  trusted: 'confirmed',
  new: 'scheduled',
  returning: 'scheduled',
}

const PART_FILL: Record<CustomerRecordPart['key'], string> = {
  confirmed: 'bg-brand',
  canceled: 'bg-ak-danger',
  noReply: 'bg-ak-warning',
}

/**
 * The customer's record in the order details: the verdict, how many other
 * orders they confirmed, a bar and the three counts behind it, and whether
 * other Akeed stores are included. The bar only repeats the counts written
 * under it, so it is hidden from screen readers.
 */
export function CustomerHistoryPanel({
  history,
}: {
  history: VerificationItem['customer_history']
}) {
  const t = useTranslations('dashboard.confirmations.customer')
  const view = useCustomerRecordView(history)
  if (!view) return null
  return (
    <section
      aria-labelledby="customer-history-title"
      className="border-border rounded-xl border px-4 py-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h3
          id="customer-history-title"
          className="text-foreground text-sm font-semibold"
        >
          {t('heading')}
        </h3>
        <StatusBadge kind={BADGE_KIND[view.kind]} icon={false}>
          {view.label}
        </StatusBadge>
      </div>

      {view.headline && (
        <p className="text-muted-foreground mt-2 text-sm">
          {view.headline((chunks) => (
            <strong className="text-foreground text-lg font-semibold tabular-nums">
              {chunks}
            </strong>
          ))}
        </p>
      )}

      {view.parts.length > 0 && (
        <>
          <div
            aria-hidden="true"
            className="bg-neutral-soft mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full"
          >
            {view.parts
              .filter((part) => part.percent > 0)
              .map((part) => (
                <span
                  key={part.key}
                  className={cn('h-full', PART_FILL[part.key])}
                  style={{ width: `${part.percent}%` }}
                />
              ))}
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {view.parts.map((part) => (
              <div key={part.key}>
                <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2 shrink-0 rounded-xs',
                      PART_FILL[part.key]
                    )}
                  />
                  {part.label}
                </dt>
                <dd className="text-foreground ps-3.5 text-base font-semibold tabular-nums">
                  <bdi dir="ltr">{part.count}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {view.hint && (
        <p className="text-muted-foreground mt-1 text-sm">{view.hint}</p>
      )}

      {view.otherStores && (
        <p className="border-border text-muted-foreground mt-3 flex items-center gap-1.5 border-t pt-3 text-xs">
          <Store aria-hidden="true" className="size-3.5 shrink-0" />
          {view.otherStores}
        </p>
      )}
    </section>
  )
}
