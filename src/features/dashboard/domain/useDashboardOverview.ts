'use client'

import { useQuery } from '@tanstack/react-query'
import { useStartupReady } from '@/shared/hooks/useStartupPerformance'
import { useVerificationProgress } from '../api/verificationProgress'
import { verificationOverviewOptions } from '../api/verificationQueries'
import {
  AWAITING_POLL_INTERVAL_MS,
  heldOrdersPollInterval,
} from './confirmationsPolling'
import type { DashboardStatsDateRange } from '../model/dashboard.model'

/**
 * The dashboard overview's numbers, from the one aggregate endpoint.
 *
 * Held-order recovery and customer replies both update without a reload.
 */
export function useDashboardOverview(dateRange: DashboardStatsDateRange) {
  const query = useQuery({
    ...verificationOverviewOptions(dateRange),
    refetchInterval: (current) => {
      const overview = current.state.data?.overview
      return (overview?.funnel.no_reply_yet ?? 0) > 0
        ? AWAITING_POLL_INTERVAL_MS
        : false
    },
  })
  useVerificationProgress(
    'capacity',
    [],
    heldOrdersPollInterval(query.data?.capacity)
  )
  useStartupReady('dashboard-overview-ready', query.isSuccess)

  return {
    overview: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError && !query.data,
    retry: () => void query.refetch(),
  }
}
