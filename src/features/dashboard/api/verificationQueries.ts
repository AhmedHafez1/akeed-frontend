import {
  infiniteQueryOptions,
  queryOptions,
  replaceEqualDeep,
  type InfiniteData,
  type QueryFunctionContext,
  type QueryKey,
} from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'
import {
  buildVerificationsQuery,
  VERIFICATIONS_PAGE_SIZE,
} from '../domain/verificationFilters'
import type {
  ConfirmationsTab,
  DashboardOverviewResponse,
  DashboardStatsDateRange,
  DashboardStatsResponse,
  NeedsActionReasonFilter,
  VerificationsResponse,
  VerificationStatusFilter,
} from '../model/dashboard.model'

export function verificationListInfiniteOptions(
  statusFilter: VerificationStatusFilter,
  dateRange: DashboardStatsDateRange,
  importBatchId?: string
) {
  const query = buildVerificationsQuery({
    statusFilter,
    dateRange,
    importBatchId,
  })

  return infiniteQueryOptions({
    // The batch belongs in the key: two filters must not share a cache
    // entry, or clearing the chip would show the filtered page.
    queryKey: queryKeys.verifications.list({
      status: statusFilter,
      dateRange,
      importBatchId,
    }),
    ...firstPageRefresh(new URLSearchParams(query)),
    // Outcomes arrive by WhatsApp webhook, not from this tab, so returning to
    // the tab always re-reads rather than trusting a still-fresh cache.
    refetchOnWindowFocus: 'always',
  })
}

export function verificationStatsOptions(dateRange: DashboardStatsDateRange) {
  return queryOptions({
    queryKey: queryKeys.verifications.stats(dateRange),
    queryFn: ({ signal }) =>
      api.get<DashboardStatsResponse>(
        `/api/verifications/stats?date_range=${encodeURIComponent(dateRange)}`,
        { signal }
      ),
    select: (response) => response.stats,
    refetchOnWindowFocus: 'always',
  })
}

/** Rows fetched per request by the confirmations table, in both modes. */
export const CONFIRMATIONS_PAGE_SIZE = VERIFICATIONS_PAGE_SIZE

type ConfirmationCursor = { cursor: string | null; index: number }
type ConfirmationWindow = InfiniteData<
  VerificationsResponse,
  ConfirmationCursor
>

// TanStack walks the entire page chain on a timer, focus or invalidation.
// Only fetch a continuation on an actual scroll. If the boundary changed,
// discard the disconnected tail rather than introducing gaps or duplicates.
function firstPageRefresh(params: URLSearchParams) {
  return {
    initialPageParam: { cursor: null, index: 0 } as ConfirmationCursor,
    getNextPageParam: (
      page: VerificationsResponse,
      pages: VerificationsResponse[]
    ) =>
      page.next_cursor
        ? { cursor: page.next_cursor, index: pages.length }
        : undefined,
    queryFn: async ({
      pageParam,
      client,
      queryKey,
      signal,
    }: QueryFunctionContext<QueryKey, ConfirmationCursor>) => {
      const cached = client.getQueryData<ConfirmationWindow>(queryKey)
      if (pageParam.index > 0 && cached?.pages[pageParam.index])
        return cached.pages[pageParam.index]
      const page = new URLSearchParams(params)
      page.set('limit', String(CONFIRMATIONS_PAGE_SIZE))
      if (pageParam.cursor) {
        page.set('cursor', pageParam.cursor)
        page.set('include_context', 'false')
      } else {
        const versions = cached?.pages[0]?.data.flatMap((row) =>
          row.details_version ? [row.details_version] : []
        )
        page.set('known_details', versions?.join(',') || 'initial')
      }
      const response = await api.get<VerificationsResponse>(
        '/api/verifications?' + page,
        { signal }
      )
      if (!response.data?.some((row) => row.reuse_details)) return response
      const data = response.data.map((row) => {
        if (!row.reuse_details) return row
        const old = cached?.pages[0]?.data.find(
          (item) =>
            item.order_id === row.order_id &&
            item.details_version === row.details_version
        )
        if (!old) throw new Error('Missing cached order details')
        return {
          ...row,
          reuse_details: false,
          line_items: old.line_items,
          shipping_address: old.shipping_address,
        }
      })
      return { ...response, data }
    },
    structuralSharing: (previous: unknown, incoming: unknown) => {
      const next = incoming as ConfirmationWindow
      const old = previous as ConfirmationWindow | undefined
      if (
        next.pages.length > 1 &&
        old?.pages[1] &&
        old.pages[0].next_cursor !== next.pages[0].next_cursor
      ) {
        return replaceEqualDeep(previous, {
          pages: next.pages.slice(0, 1),
          pageParams: next.pageParams.slice(0, 1),
        })
      }
      return replaceEqualDeep(previous, incoming)
    },
  }
}

export interface ConfirmationsListParams {
  messages?: 'unread' | 'any'
  tab: ConfirmationsTab
  dateRange: DashboardStatsDateRange
  search: string
  /** Narrows the list to the orders one import batch created. */
  importBatchId?: string
  /** Narrows Needs action to one reason, filtered before paging. */
  reason?: NeedsActionReasonFilter
}

/**
 * The confirmations table as one growing list: tab and search are answered by
 * the server, and each further page is fetched with the previous page's
 * cursor as the merchant scrolls.
 */
export function confirmationsListOptions({
  tab,
  dateRange,
  search,
  importBatchId,
  reason,
  messages,
}: ConfirmationsListParams) {
  const params = new URLSearchParams({
    date_range: dateRange,
  })
  if (messages) params.set('messages', messages)
  if (tab !== 'all') params.set('tab', tab)
  if (search) params.set('q', search)
  if (importBatchId) params.set('importBatchId', importBatchId)
  if (reason && tab === 'needs_action') params.set('reason', reason)

  return infiniteQueryOptions({
    queryKey: queryKeys.verifications.list({
      status: `tab:${tab}`,
      messages,
      dateRange,
      search,
      importBatchId,
      reason: tab === 'needs_action' ? reason : undefined,
      infinite: true,
    }),
    ...firstPageRefresh(params),
    placeholderData: (previous, query) => {
      // Never show an unread result under an outcome tab (or vice versa).
      const filters = query?.queryKey[2]
      return messages || filters?.messages ? undefined : previous
    },
    refetchOnWindowFocus: 'always',
  })
}

/** Everything the dashboard overview shows, from one request. */
export function verificationOverviewOptions(
  dateRange: DashboardStatsDateRange,
  reason?: NeedsActionReasonFilter
) {
  const params = new URLSearchParams({ date_range: dateRange })
  if (reason) params.set('reason', reason)
  return queryOptions({
    queryKey: queryKeys.verifications.overview(dateRange, reason),
    queryFn: ({ signal }) =>
      api.get<DashboardOverviewResponse>(
        `/api/verifications/overview?${params}`,
        { signal }
      ),
    select: (response) => response.overview,
    refetchOnWindowFocus: 'always',
  })
}
