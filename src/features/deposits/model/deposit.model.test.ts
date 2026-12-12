import { describe, expect, it } from 'vitest'
import {
  depositFooter,
  depositMoneyStage,
  depositRowAction,
  depositStatusKind,
  needsConfirmation,
  type DepositSummary,
} from './deposit.model'

function depositSummary(
  overrides: Partial<DepositSummary> = {}
): DepositSummary {
  return {
    id: 'deposit-1',
    state: 'receipt_received',
    revision: 3,
    requestFailure: null,
    requestedAmountMinor: 15000,
    receivedAmountMinor: null,
    currency: 'EGP',
    codToCollectMinor: null,
    orderTotalMinor: 100000,
    handoffState: null,
    syncState: null,
    hasReceipt: true,
    receiptState: 'saved',
    dueAt: '2026-12-04T10:00:00Z',
    overdueAt: null,
    replyOutcome: null,
    allowedActions: ['received', 'reject', 'waive'],
    ...overrides,
  }
}

describe('depositStatusKind', () => {
  it('lets the needs-action reason name the status', () => {
    const kind = (action_reason: string) =>
      depositStatusKind({ status: 'awaiting_deposit', action_reason })
    expect(kind('deposit_receipt_review')).toBe('review')
    expect(kind('deposit_overdue')).toBe('overdue')
    expect(kind('deposit_cod_handoff_required')).toBe('handoff')
    expect(kind('deposit_reconciliation_required')).toBe('reconciliation')
    expect(kind('deposit_discount_failed')).toBe('sync')
    expect(kind('deposit_request_failed')).toBe('failed')
    expect(kind('deposit_refund_check')).toBe('refund')
  })

  it('reads an open deposit without a reason as waiting', () => {
    expect(depositStatusKind({ status: 'awaiting_deposit' })).toBe('awaiting')
    expect(
      depositStatusKind({
        status: 'awaiting_deposit',
        action_reason: 'no_reply',
      })
    ).toBe('awaiting')
  })

  it('leaves settled and plain orders to their own status', () => {
    expect(depositStatusKind({ status: 'confirmed' })).toBeNull()
    expect(
      depositStatusKind({ status: 'canceled', action_reason: null })
    ).toBeNull()
  })

  it('keeps an accepted deposit visible while its balance needs reconciliation', () => {
    const deposit = depositSummary({ state: 'received' })
    expect(
      depositStatusKind({
        status: 'awaiting_deposit',
        action_reason: 'deposit_reconciliation_required',
        deposit,
      })
    ).toBe('received')
    expect(depositStatusKind({ status: 'confirmed', deposit })).toBe('received')
    expect(
      depositStatusKind({
        status: 'canceled',
        action_reason: 'deposit_refund_check',
        deposit,
      })
    ).toBe('refund')
  })
})

describe('accepted deposit store update', () => {
  const received = (overrides: Partial<DepositSummary>) =>
    depositStatusKind({
      status: 'awaiting_deposit',
      deposit: depositSummary({ state: 'received', ...overrides }),
    })

  it('shows Updating Shopify while the sync runs, then Deposit confirmed', () => {
    expect(received({ syncState: 'pending' })).toBe('syncing')
    expect(received({ syncState: 'synced', handoffState: 'ready' })).toBe(
      'received'
    )
  })

  it('names a failed Shopify update instead of hiding it behind Deposit confirmed', () => {
    expect(received({ syncState: 'failed' })).toBe('sync')
    expect(received({ syncState: 'synced', handoffState: 'edit_failed' })).toBe(
      'sync'
    )
  })
})

describe('depositRowAction', () => {
  it('offers Review receipt for a receipt to review', () => {
    expect(
      depositRowAction({
        status: 'awaiting_deposit',
        action_reason: 'deposit_receipt_review',
      })
    ).toBe('review')
  })

  it('offers Check deposit for other deposit work', () => {
    for (const action_reason of [
      'deposit_overdue',
      'deposit_cod_handoff_required',
      'deposit_reconciliation_required',
      'deposit_discount_failed',
      'deposit_refund_check',
    ])
      expect(
        depositRowAction({ status: 'awaiting_deposit', action_reason })
      ).toBe('check')
    expect(
      depositRowAction({
        status: 'awaiting_deposit',
        deposit: depositSummary({ state: 'received', syncState: 'failed' }),
      })
    ).toBe('check')
  })

  it('adds nothing while waiting, updating or done', () => {
    expect(depositRowAction({ status: 'awaiting_deposit' })).toBeNull()
    expect(
      depositRowAction({
        status: 'awaiting_deposit',
        deposit: depositSummary({ state: 'received', syncState: 'pending' }),
      })
    ).toBeNull()
    expect(
      depositRowAction({
        status: 'confirmed',
        deposit: depositSummary({ state: 'received', syncState: 'synced' }),
      })
    ).toBeNull()
    expect(depositRowAction({ status: 'confirmed' })).toBeNull()
  })
})

describe('depositMoneyStage', () => {
  it('projects the COD until the deposit is accepted', () => {
    expect(depositMoneyStage(depositSummary(), false)).toBe('pending')
    expect(
      depositMoneyStage(depositSummary({ state: 'received' }), false)
    ).toBe('accepted')
    expect(depositMoneyStage(depositSummary({ state: 'waived' }), false)).toBe(
      'waived'
    )
  })

  it('hides the money of a canceled order or a voided deposit', () => {
    expect(depositMoneyStage(depositSummary(), true)).toBe('hidden')
    expect(depositMoneyStage(depositSummary({ state: 'voided' }), false)).toBe(
      'hidden'
    )
  })
})

describe('depositFooter', () => {
  it('leads a receipt with Deposit received, then a new receipt, then Skip', () => {
    expect(depositFooter(depositSummary())).toEqual({
      primary: 'received',
      secondary: ['reject'],
      plain: 'waive',
    })
  })

  it('offers Deposit received only once there is a receipt to look at', () => {
    expect(
      depositFooter(
        depositSummary({
          state: 'requested',
          hasReceipt: false,
          allowedActions: ['received', 'waive'],
        })
      )
    ).toEqual({ primary: null, secondary: [], plain: 'waive' })
  })

  it('leads an overdue order with Cancel order', () => {
    expect(
      depositFooter(
        depositSummary({
          state: 'requested',
          hasReceipt: false,
          overdueAt: '2026-12-04T10:00:00Z',
          allowedActions: ['received', 'waive', 'cancel_overdue'],
        })
      )
    ).toEqual({ primary: 'cancel_overdue', secondary: [], plain: 'waive' })
  })

  it('leads a failed Shopify update with Try again beside the handoff', () => {
    expect(
      depositFooter(
        depositSummary({
          state: 'received',
          handoffState: 'edit_failed',
          allowedActions: ['confirm_handoff', 'retry_sync'],
        })
      )
    ).toEqual({
      primary: 'retry_sync',
      secondary: ['confirm_handoff'],
      plain: null,
    })
  })

  it('shows nothing to decide for a viewer', () => {
    expect(depositFooter(depositSummary({ allowedActions: [] }))).toEqual({
      primary: null,
      secondary: [],
      plain: null,
    })
  })
})

describe('needsConfirmation', () => {
  it('asks before money or the order changes, not before a retry or a review', () => {
    expect(needsConfirmation('received')).toBe(true)
    expect(needsConfirmation('waive')).toBe(true)
    expect(needsConfirmation('cancel_overdue')).toBe(true)
    expect(needsConfirmation('confirm_handoff')).toBe(true)
    expect(needsConfirmation('retry_sync')).toBe(false)
    expect(needsConfirmation('review_balance')).toBe(false)
  })
})
