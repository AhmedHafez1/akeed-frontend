import { describe, expect, it } from 'vitest'
import type {
  NeedsActionItem,
  VerificationItem,
} from '../model/dashboard.model'
import { isNeedsActionRow, resolveRowStatus } from './confirmationRowStatus'
import { needsActionRowModel } from './needsActionRow'

function row(overrides: Partial<VerificationItem>): VerificationItem {
  return {
    status: 'awaiting_deposit',
    is_test: false,
    ...overrides,
  } as VerificationItem
}

describe('a deposit order in the confirmations list', () => {
  it('wears its deposit state in place of the status, on one line', () => {
    expect(resolveRowStatus(row({}))).toEqual({
      badge: 'deposit.awaiting',
      tone: 'neutral',
      kind: 'pending',
      embeddedTone: 'info',
    })
    expect(
      resolveRowStatus(row({ action_reason: 'deposit_receipt_review' }))
    ).toMatchObject({
      badge: 'deposit.review',
      kind: 'needsAction',
      embeddedTone: 'attention',
    })
    expect(
      resolveRowStatus(row({ action_reason: 'deposit_overdue' }))
    ).toMatchObject({ badge: 'deposit.overdue', embeddedTone: 'warning' })
    expect(
      resolveRowStatus(row({ action_reason: 'deposit_discount_failed' }))
    ).toMatchObject({
      badge: 'deposit.sync',
      kind: 'failed',
      embeddedTone: 'critical',
    })
  })

  it('keeps a settled deposit order on its own status', () => {
    expect(resolveRowStatus(row({ status: 'confirmed' })).badge).toBe(
      'confirmed'
    )
  })

  it('highlights a receipt to review but not an order still waiting', () => {
    expect(
      isNeedsActionRow(row({ action_reason: 'deposit_receipt_review' }))
    ).toBe(true)
    expect(isNeedsActionRow(row({}))).toBe(false)
  })
})

function item(type: string): NeedsActionItem {
  return {
    verification_id: 'v-1',
    order_id: 'order-uuid-1234',
    external_order_id: null,
    platform: 'shopify',
    order_number: '1138',
    customer_name: 'Synthetic Customer',
    customer_phone: '+201000000000',
    total_price: '1000',
    currency: 'EGP',
    reason: {
      type,
      since: '2026-12-03T10:00:00Z',
      hours: null,
      failure_code: null,
    },
    capabilities: [
      { action: 'merchant_manual_confirmation', supported: true },
      { action: 'merchant_no_reply_cancellation', supported: true },
    ],
  } as unknown as NeedsActionItem
}

const options = { fallbackPrefix: 'Order', canAct: true }

describe('a deposit order under Needs your action', () => {
  it('is reviewed in the details, never confirmed or canceled from the row', () => {
    expect(
      needsActionRowModel(item('deposit_receipt_review'), options)
    ).toEqual({
      orderLabel: '#1138',
      status: {
        kind: 'needsAction',
        badge: 'deposit.review',
        embeddedTone: 'attention',
      },
      chatUrl: null,
      confirmable: false,
      cancelable: false,
      changeRequest: null,
      shipping: null,
      deposit: { kind: 'review' },
      duplicate: null,
    })
  })

  it('reads a failed request and a failed Shopify update as critical', () => {
    for (const reason of ['deposit_request_failed', 'deposit_discount_failed'])
      expect(needsActionRowModel(item(reason), options).status).toMatchObject({
        kind: 'failed',
        embeddedTone: 'critical',
      })
    expect(
      needsActionRowModel(item('deposit_refund_check'), options).status
    ).toMatchObject({ badge: 'deposit.refund', embeddedTone: 'warning' })
  })
})
