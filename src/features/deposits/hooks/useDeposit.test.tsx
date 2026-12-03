import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http'
import type { DepositDetail } from '../model/deposit.model'

const decideDeposit = vi.fn()
const fetchReceiptLink = vi.fn()

vi.mock('../api/depositApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/depositApi')>()),
  decideDeposit: (...args: unknown[]) => decideDeposit(...args),
  fetchReceiptLink: (...args: unknown[]) => fetchReceiptLink(...args),
}))

const { useDepositDecision, useReceiptLink } = await import('./useDeposit')

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const detail = { id: 'deposit-1', revision: 4 } as DepositDetail

function sentKey(call: number): string {
  return decideDeposit.mock.calls[call][1].idempotencyKey
}

describe('useDepositDecision', () => {
  beforeEach(() => {
    decideDeposit.mockReset()
  })

  it('sends the same key again after a transport failure', async () => {
    decideDeposit
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(detail)
    const { result } = renderHook(() => useDepositDecision('v-1'), { wrapper })

    let first: unknown
    await act(async () => {
      first = await result.current.decide('received', 3)
    })
    expect(first).toEqual({ ok: false, error: 'generic' })
    await act(async () => {
      await result.current.decide('received', 3)
    })

    expect(decideDeposit).toHaveBeenNthCalledWith(1, 'v-1', {
      action: 'received',
      expectedRevision: 3,
      idempotencyKey: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      ),
    })
    expect(sentKey(1)).toBe(sentKey(0))
  })

  it('takes a new key for another decision or after the server answered', async () => {
    decideDeposit
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(
        new ApiError('conflict', 409, 'DEPOSIT_STATE_CONFLICT')
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { result } = renderHook(() => useDepositDecision('v-1'), { wrapper })

    let conflict: unknown
    await act(async () => {
      await result.current.decide('received', 3)
    })
    await act(async () => {
      conflict = await result.current.decide('waive', 3)
    })
    await act(async () => {
      await result.current.decide('waive', 3)
    })

    expect(conflict).toEqual({ ok: false, error: 'conflict' })
    expect(sentKey(1)).not.toBe(sentKey(0))
    expect(sentKey(2)).not.toBe(sentKey(1))
  })

  it('reads a viewer refusal and a closed deposit', async () => {
    decideDeposit
      .mockRejectedValueOnce(
        new ApiError('role', 403, 'VERIFICATION_ROLE_REQUIRED')
      )
      .mockRejectedValueOnce(new ApiError('gone', 404, 'DEPOSIT_NOT_FOUND'))
    const { result } = renderHook(() => useDepositDecision('v-1'), { wrapper })
    const outcomes: unknown[] = []
    await act(async () => {
      outcomes.push(await result.current.decide('received', 3))
      outcomes.push(await result.current.decide('received', 3))
    })
    expect(outcomes).toEqual([
      { ok: false, error: 'readOnly' },
      { ok: false, error: 'gone' },
    ])
  })
})

describe('useReceiptLink', () => {
  it('keeps the signed link in its own state and drops it on clear', async () => {
    fetchReceiptLink.mockResolvedValueOnce({
      url: 'https://storage.example.test/receipt.jpg?token=synthetic',
      expiresIn: 60,
    })
    const { result } = renderHook(() => useReceiptLink('v-1', 'receipt-1'), {
      wrapper,
    })
    await act(async () => {
      await result.current.load()
    })
    expect(result.current.state).toEqual({
      status: 'ready',
      url: 'https://storage.example.test/receipt.jpg?token=synthetic',
    })
    act(() => result.current.clear())
    expect(result.current.state).toEqual({ status: 'idle' })
  })

  it('reports an unavailable receipt without the link', async () => {
    fetchReceiptLink.mockRejectedValueOnce(new ApiError('gone', 404))
    const { result } = renderHook(() => useReceiptLink('v-1', 'receipt-1'), {
      wrapper,
    })
    await act(async () => {
      await result.current.load()
    })
    expect(result.current.state).toEqual({ status: 'unavailable' })
  })
})
