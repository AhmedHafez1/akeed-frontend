'use client'

import Link from 'next/link'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { withLocale } from '@/shared/lib/locale'
import { cn } from '@/shared/lib/utils'
import { InfoHint, akButton } from '@/shared/ui'
import { useBlockedOrdersBanner } from '@/features/dashboard/domain/useBlockedOrdersBanner'
import type { CapacitySummary } from '@/features/dashboard/model/dashboard.model'

export function BlockedOrdersBanner({
  capacity,
  timeZone,
}: {
  capacity: CapacitySummary | null | undefined
  timeZone: string
}) {
  const { locale } = useLocaleInfo()
  const view = useBlockedOrdersBanner(capacity, timeZone)
  if (!view) return null
  const warning = view.tone === 'critical' ? view : null

  return (
    <div
      role={warning ? 'alert' : 'status'}
      className={cn(
        'rounded-ak-card flex flex-col gap-3 border px-6 py-4 md:flex-row md:items-center md:gap-6',
        warning
          ? 'border-ak-danger/30 bg-ak-danger-soft'
          : 'border-ak-info/30 bg-ak-info-soft'
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p
          className={cn(
            'text-ak-body font-semibold',
            warning ? 'text-ak-danger' : 'text-ak-info'
          )}
        >
          {view.title}
        </p>
        {warning && (
          <>
            <p className="text-ak-body text-foreground">{warning.body}</p>
            <p className="text-ak-body text-muted-foreground flex items-center gap-1">
              {warning.remaining}
              <InfoHint label={view.title} content={warning.note} />
            </p>
          </>
        )}
      </div>
      {warning?.cta && (
        <Link
          href={withLocale('/billing', locale)}
          className={akButton({ variant: 'tinted', size: 'row' })}
        >
          {warning.cta.label}
        </Link>
      )}
    </div>
  )
}
