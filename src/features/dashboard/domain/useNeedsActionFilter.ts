'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { verificationOverviewOptions } from '../api/verificationQueries'
import type {
  DashboardOverview,
  DashboardStatsDateRange,
  NeedsActionReasonFilter,
} from '../model/dashboard.model'

/**
 * The Needs your action card's filter. "All" shows the overview's own
 * items; a reason asks the server again, which filters before its limit, so
 * an older receipt beyond the first three still shows.
 */
export function useNeedsActionFilter(
  dateRange: DashboardStatsDateRange,
  overview: DashboardOverview | null | undefined
) {
  const [reason, setReason] = useState<NeedsActionReasonFilter | null>(null)
  const filtered = useQuery({
    ...verificationOverviewOptions(dateRange, reason ?? undefined),
    enabled: reason !== null,
  })
  const available = overview?.needs_action.receipts_to_review !== undefined
  const active = available ? reason : null
  return {
    /** Null while deposits are off: no chips. */
    receiptsToReview: available
      ? (overview?.needs_action.receipts_to_review ?? 0)
      : null,
    reason: active,
    setReason,
    needsAction:
      active === null ? overview?.needs_action : filtered.data?.needs_action,
    isFiltering: active !== null && filtered.isPending,
  }
}
