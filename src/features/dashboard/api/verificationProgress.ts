import { useCallback } from 'react'
import {
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import {
  useEmitDomainEvent,
  type DomainEvent,
} from '@/shared/query/domainEvents'
import { queryKeys } from '@/shared/query/keys'
import { createLogger } from '@/shared/lib/logger'
import { filterAdmitsStatus } from '../domain/verificationFilters'
import type {
  CapacitySummary,
  ConfirmationsTab,
  DashboardOverviewResponse,
  DashboardPageContext,
  VerificationItem,
  VerificationsResponse,
  VerificationStatusFilter,
} from '../model/dashboard.model'

type RowChange = {
  id: string
  patch: (old: VerificationItem) => VerificationItem
  resolved?: boolean
}
type Progress = {
  local?: RowChange
  data: VerificationItem[]
  capacity?: CapacitySummary | null
  usage?: DashboardPageContext['usage']
}
type List = InfiniteData<VerificationsResponse>
type Filters = Parameters<typeof keys.list>[0]
const keys = queryKeys.verifications
const logger = createLogger('VerificationProgress')
const overviews = [...keys.all, 'overview']

function inTab(row: VerificationItem, tab: ConfirmationsTab) {
  if (tab === 'needs_action') return Boolean(row.action_reason)
  if (tab === 'change_requested') return Boolean(row.change_request)
  return tab === 'all' || row.status === tab
}

function matches(row: VerificationItem, filters: Filters) {
  if (filters.messages)
    return filters.messages === 'any'
      ? Boolean(row.customer_messages)
      : Boolean(row.customer_messages?.unread_count)
  if (filters.reason && row.action_reason !== filters.reason) return false
  return filters.status.startsWith('tab:')
    ? inTab(row, filters.status.slice(4) as ConfirmationsTab)
    : filterAdmitsStatus(filters.status as VerificationStatusFilter, row.status)
}

function patchList(list: List, filters: Filters, progress: Progress) {
  const head = list.pages[0]
  if (!head) return list
  const changes = new Map(progress.data.map((row) => [row.id, row]))
  const context = head.page_context
  const counts = context?.tab_counts && { ...context.tab_counts }
  let removed = 0
  let changed = false
  const pages = list.pages.map((page) => {
    if (
      !page.data.some(
        (row) => changes.has(row.id) || row.id === progress.local?.id
      )
    )
      return page
    changed = true
    return {
      ...page,
      data: page.data.flatMap((old) => {
        const row =
          progress.local?.id === old.id
            ? progress.local.patch(old)
            : changes.get(old.id)
        if (!row) return [old]
        if (counts && !filters.messages) {
          for (const tab of Object.keys(counts) as ConfirmationsTab[]) {
            counts[tab] = Math.max(
              0,
              counts[tab] + Number(inTab(row, tab)) - Number(inTab(old, tab))
            )
          }
        }
        if (matches(row, filters)) return [row]
        removed++
        return []
      }),
    }
  })
  const budget =
    progress.capacity !== undefined &&
    context?.capacity?.held_orders_state === 'sending'
  if (!changed && !budget) return list
  pages[0] = {
    ...pages[0],
    ...(removed && head.total_count !== undefined
      ? { total_count: Math.max(0, head.total_count - removed) }
      : {}),
    ...(context
      ? {
          page_context: {
            ...context,
            tab_counts: counts,
            ...(budget
              ? { capacity: progress.capacity, usage: progress.usage }
              : {}),
          },
        }
      : {}),
  }
  return { ...list, pages }
}

function patchOverview(current: DashboardOverviewResponse, progress: Progress) {
  const overview = current.overview
  const card = overview.needs_action
  let reviews = card.receipts_to_review
  let changed = false
  const items = card.items.flatMap((item) => {
    if (
      progress.local?.resolved &&
      item.verification_id === progress.local.id
    ) {
      changed = true
      return []
    }
    const row = progress.data.find((row) => row.id === item.verification_id)
    if (!row) return [item]
    changed = true
    const reason = row.action_reason
    if (reviews !== undefined)
      reviews = Math.max(
        0,
        reviews +
          Number(reason === 'deposit_receipt_review') -
          Number(item.reason.type === 'deposit_receipt_review')
      )
    if (!reason || (card.reason && card.reason !== reason)) return []
    return [
      {
        ...item,
        capabilities: row.capabilities ?? [],
        deposit: row.deposit,
        shipping: row.shipping,
        change_request: row.change_request,
        reason: {
          ...item.reason,
          type: reason,
          failure_code: row.failure_code ?? null,
        },
      },
    ]
  })
  const budget =
    progress.capacity !== undefined &&
    overview.capacity?.held_orders_state === 'sending'
  if (!changed && !budget) return current
  return {
    overview: {
      ...overview,
      ...(budget ? { capacity: progress.capacity } : {}),
      needs_action: {
        ...card,
        items,
        receipts_to_review: reviews,
        count: Math.max(0, card.count + items.length - card.items.length),
      },
    },
  }
}

// Keep the timestamp of the last full read. A single row update cannot
// make old statistics fresh or hide an optimistic manual order.
export function applyProgress(client: QueryClient, progress: Progress) {
  for (const [key, list] of client.getQueriesData<List>({
    queryKey: keys.lists(),
  })) {
    if (!list?.pages) continue
    const next = patchList(list, key[2] as Filters, progress)
    if (next !== list)
      client.setQueryData(key, next, {
        updatedAt: client.getQueryState(key)?.dataUpdatedAt,
      })
  }
  for (const [key, value] of client.getQueriesData<DashboardOverviewResponse>({
    queryKey: overviews,
  })) {
    if (!value?.overview?.needs_action?.items) continue
    const next = patchOverview(value, progress)
    if (next !== value)
      client.setQueryData(key, next, {
        updatedAt: client.getQueryState(key)?.dataUpdatedAt,
      })
  }
}

function readProgress(
  kind: 'row' | 'capacity' | 'deposits',
  ids: string[],
  signal: AbortSignal
) {
  const params = new URLSearchParams({ kind })
  if (ids.length) params.set('ids', ids.join(','))
  return api.get<Progress>('/api/verifications/progress?' + params, {
    signal,
    cache: 'no-store',
  })
}

// An action may change capabilities, store sync, and the reason a row
// needs attention. Only the server can determine those fields.
export async function reconcileRow(client: QueryClient, id: string) {
  if (
    !client
      .getQueryCache()
      .findAll({ type: 'active', queryKey: keys.all })
      .some((q) => q.queryKey[1] === 'list' || q.queryKey[1] === 'overview')
  )
    return
  const queryKey = ['verification-progress', 'row', id]
  try {
    await client.cancelQueries({ queryKey })
    const result = await client.fetchQuery({
      queryKey,
      queryFn: ({ signal }) => readProgress('row', [id], signal),
      retry: false,
      gcTime: 0,
      staleTime: 0,
    })
    if (!result?.data?.some((row) => row.id === id)) return
    await Promise.all(
      [keys.lists(), overviews].map((queryKey) =>
        client.cancelQueries({
          queryKey,
          predicate: (query) => !!query.state.data,
        })
      )
    )
    applyProgress(client, result)
  } catch {
    logger.warn('Unable to reconcile order after action')
  }
}

export function outcomeChange(
  id: string,
  status: 'confirmed' | 'canceled',
  operation?: VerificationItem['cancellation_operation']
): RowChange {
  return {
    id,
    resolved: true,
    patch: (old) => ({
      ...old,
      status,
      reason: null,
      action_reason: null,
      change_request: null,
      capabilities: [],
      auto_cancel: null,
      scheduled_for: null,
      follow_up_scheduled_for: null,
      failure_code: null,
      ...(status === 'confirmed'
        ? { confirmation_source: 'merchant_manual' as const }
        : {
            cancellation_operation: operation,
            canceled_in_store: operation !== undefined,
          }),
    }),
  }
}

export function useRowEvent() {
  const client = useQueryClient()
  const emit = useEmitDomainEvent()
  return useCallback(
    (event: DomainEvent, id?: string, local?: RowChange) => {
      if (local) {
        // Cancel older responses before publishing the mutation result.
        for (const queryKey of [
          keys.lists(),
          overviews,
          ['verification-progress', 'row', local.id],
        ]) {
          void client.cancelQueries({
            queryKey,
            predicate: (q) =>
              !!q.state.data || queryKey[0] === 'verification-progress',
          })
        }
        applyProgress(client, { data: [], local })
      } else if (id) void reconcileRow(client, id)
      void emit(event)
    },
    [client, emit]
  )
}

export function useVerificationProgress(
  kind: 'capacity' | 'deposits',
  ids: string[],
  interval: number | false
) {
  const client = useQueryClient()
  useQuery({
    queryKey: ['verification-progress', kind, ids],
    queryFn: async ({ signal }) => {
      const progress = await readProgress(kind, ids, signal)
      if (!signal.aborted) applyProgress(client, progress)
      return null
    },
    enabled: !!interval,
    initialData: null,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchInterval: interval,
    gcTime: 0,
    retry: false,
  })
}
