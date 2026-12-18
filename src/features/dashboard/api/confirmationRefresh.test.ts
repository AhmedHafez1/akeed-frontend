import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/lib/auth'
import { confirmationsListOptions } from './verificationQueries'

vi.mock('@/shared/lib/auth', () => ({ api: { get: vi.fn() } }))

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const requests: URLSearchParams[] = []
  let revision = 0
  let failAt = -1
  let available = 400
  vi.mocked(api.get).mockImplementation(async (url) => {
    const p = new URL(String(url), 'https://example.com').searchParams
    requests.push(p)
    const [version, start] = (p.get('cursor') ?? revision + ':0')
      .split(':')
      .map(Number)
    if (version !== revision) throw new Error('stale cursor')
    if (start === failAt) throw new Error('interrupted')
    const end = Math.min(start + Number(p.get('limit')), available)
    return {
      data: Array.from({ length: end - start }, (_, index) => ({
        id: String(start + index - revision),
      })),
      next_cursor: end >= available ? null : revision + ':' + end,
      ...(start === 0
        ? {
            total_count: available,
            page_context: { permissions: { can_cancel_orders: true } },
          }
        : {}),
    }
  })
  const observer = new InfiniteQueryObserver(
    client,
    confirmationsListOptions({
      dateRange: 'last_30_days',
      tab: 'needs_action',
      search: '312',
    })
  )
  return {
    observer,
    requests,
    refresh: async (fail = -1, size = 400) => {
      requests.length = 0
      if (size !== available) revision++
      failAt = fail
      available = size
      return observer.refetch()
    },
  }
}

describe('confirmation refresh', () => {
  afterEach(() => vi.clearAllMocks())

  it.each([30, 90, 150, 300])(
    'refreshes only the first 30 of %i loaded rows and keeps scrolling by 30',
    async (size) => {
      const { observer, requests, refresh } = setup()
      await observer.refetch()
      for (let i = 30; i < size; i += 30) await observer.fetchNextPage()
      expect(requests.map((p) => Number(p.get('limit')))).toEqual(
        Array(size / 30).fill(30)
      )
      expect(
        requests.slice(1).every((p) => p.get('include_context') === 'false')
      ).toBe(true)
      const result = await refresh()
      expect(result.error).toBeNull()
      expect(requests.map((p) => Number(p.get('limit')))).toEqual([30])
      for (const [i, p] of requests.entries()) {
        expect(p.get('include_context')).toBe(i === 0 ? null : 'false')
        expect(p.get('q')).toBe('312')
        expect(p.get('tab')).toBe('needs_action')
      }
      expect(result.data?.pages[0].total_count).toBe(400)
      expect(
        result.data?.pages.flatMap((p) => p.data.map((row) => row.id))
      ).toEqual(Array.from({ length: size }, (_, i) => String(i)))
      const more = await observer.fetchNextPage()
      expect(requests.at(-1)?.get('limit')).toBe('30')
      expect(more.data?.pages.flatMap((p) => p.data)).toHaveLength(size + 30)
    }
  )

  it('keeps the last complete result on failure and stops at a shortened list', async () => {
    const { observer, refresh } = setup()
    await observer.refetch()
    for (let i = 0; i < 4; i++) await observer.fetchNextPage()
    const previous = observer.getCurrentResult().data
    const failed = await refresh(0)
    expect(failed.isError).toBe(true)
    expect(failed.data).toBe(previous)
    const retry = await refresh(-1, 41)
    expect(observer.getCurrentResult().hasNextPage).toBe(true)
    expect(retry.data?.pages).toHaveLength(1)
    const more = await observer.fetchNextPage()
    expect(more.data?.pages.flatMap((p) => p.data)).toHaveLength(41)
  })
})
