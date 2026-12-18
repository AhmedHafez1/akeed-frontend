import { describe, expect, it } from 'vitest'
import type {
  CapacitySummary,
  VerificationItem,
} from '../model/dashboard.model'
import {
  AWAITING_POLL_INTERVAL_MS,
  SHIPPING_REPLY_POLL_INTERVAL_MS,
  routinePollInterval,
  heldOrdersPollInterval,
  pendingDepositIds,
  DEPOSIT_SYNC_POLL_INTERVAL_MS,
} from './confirmationsPolling'

const NOW = Date.parse('2026-11-27T12:00:00Z')

function row(overrides: Partial<VerificationItem>): VerificationItem {
  return {
    status: 'confirmed',
    shipping: null,
    ...overrides,
  } as VerificationItem
}

function shipped(
  over: Partial<NonNullable<VerificationItem['shipping']>>
): VerificationItem {
  return row({
    shipping: {
      status: 'read',
      customer_reply: null,
      updated_at: '2026-11-27T09:00:00Z',
      ...over,
    } as VerificationItem['shipping'],
  })
}

describe('routinePollInterval', () => {
  it('uses three minutes for ordinary checks', () => {
    expect(AWAITING_POLL_INTERVAL_MS).toBe(180_000)
    expect(SHIPPING_REPLY_POLL_INTERVAL_MS).toBe(180_000)
  })
  it('refreshes a canceled reply while Shopify is verifying the cancellation', () => {
    const cancellation = { status: 'pending', reason: null } as const
    expect(
      routinePollInterval(
        [row({ status: 'canceled', customer_cancellation: cancellation })],
        NOW
      )
    ).toBe(AWAITING_POLL_INTERVAL_MS)
    expect(
      routinePollInterval(
        [
          row({
            status: 'canceled',
            customer_cancellation: { ...cancellation, status: 'verified' },
          }),
        ],
        NOW
      )
    ).toBe(false)
  })
  it('polls for sending even with no loaded rows and stops on the next state', () => {
    const capacity: CapacitySummary = {
      held_orders_state: 'sending',
      blocked_count: 2,
      action: 'upgrade',
      mode: 'plan',
      remaining: 1,
      reset_at: null,
    }
    expect(heldOrdersPollInterval(capacity)).toBe(5_000)
    expect(heldOrdersPollInterval({ ...capacity, blocked_count: 0 })).toBe(
      false
    )
    expect(
      heldOrdersPollInterval({ ...capacity, held_orders_state: 'waiting' })
    ).toBe(false)
    expect(
      heldOrdersPollInterval({
        ...capacity,
        held_orders_state: 'out_of_capacity',
      })
    ).toBe(false)
  })

  it('polls every three minutes while a confirmation reply is awaited', () => {
    expect(
      routinePollInterval([row({ status: 'read' }), shipped({})], NOW)
    ).toBe(AWAITING_POLL_INTERVAL_MS)
  })

  it.each(['received', 'waived'] as const)(
    'refreshes every 5 s while a %s deposit syncs and stops when it settles',
    (state) => {
      const deposit = (syncState: 'pending' | 'synced' | 'failed') =>
        ({ state, syncState }) as NonNullable<VerificationItem['deposit']>

      const rows = [
        row({ id: 'a', deposit: deposit('pending') }),
        row({ status: 'read' }),
      ]
      expect(pendingDepositIds(rows)).toEqual(['a'])
      expect(DEPOSIT_SYNC_POLL_INTERVAL_MS).toBe(5_000)
      expect(routinePollInterval(rows, NOW)).toBe(180_000)
      for (const settled of ['synced', 'failed'] as const) {
        expect(pendingDepositIds([row({ deposit: deposit(settled) })])).toEqual(
          []
        )
      }
    }
  )

  it('polls every three minutes while a recent Shipped message has no reply', () => {
    expect(routinePollInterval([row({}), shipped({})], NOW)).toBe(
      SHIPPING_REPLY_POLL_INTERVAL_MS
    )
  })

  it('stops once the reply came, the message is a day old, or it never went out', () => {
    expect(
      routinePollInterval([shipped({ customer_reply: 'home' })], NOW)
    ).toBe(false)
    expect(
      routinePollInterval(
        [shipped({ updated_at: '2026-11-26T11:00:00Z' })],
        NOW
      )
    ).toBe(false)
    expect(routinePollInterval([shipped({ status: 'failed' })], NOW)).toBe(
      false
    )
    expect(routinePollInterval([row({})], NOW)).toBe(false)
  })
})
