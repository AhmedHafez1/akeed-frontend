import { queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'
import type { DashboardActivationState } from '../model/activation.model'

interface OnboardingStateEnvelope {
  state: DashboardActivationState
}

/**
 * The store's first-run state, read from the onboarding endpoint the setup
 * flow writes. Dashboard keeps its own view of it rather than importing the
 * onboarding feature; both meet on `queryKeys.onboarding.state`.
 */
export function activationStateOptions() {
  return queryOptions({
    queryKey: queryKeys.onboarding.state(),
    queryFn: ({ signal }) =>
      api.get<OnboardingStateEnvelope>('/api/onboarding/state', { signal }),
    select: (response) => response.state,
    // The first real confirmation arrives by webhook, so coming back to the
    // tab re-reads it instead of trusting a fresh-looking cache.
    refetchOnWindowFocus: 'always',
    refetchInterval: (query) =>
      activationRefetchInterval(
        query.state.data?.state.sendingAvailability?.paidThroughAt
      ),
  })
}

// setInterval overflows above ~24.8 days and would fire at once.
const MAX_REFETCH_DELAY_MS = 24 * 60 * 60 * 1000

/**
 * Re-read only when a paid period ends, so the banner flips on time. Anything
 * else that changes the state invalidates the query, so there is no poll.
 */
export function activationRefetchInterval(
  paidThroughAt: string | null | undefined,
  now: number = Date.now()
): number | false {
  if (!paidThroughAt) return false
  const expires = Date.parse(paidThroughAt) - now
  if (!Number.isFinite(expires) || expires <= 0) return false
  return Math.min(expires + 100, MAX_REFETCH_DELAY_MS)
}
