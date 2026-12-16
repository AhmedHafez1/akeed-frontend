import { describe, expect, it } from 'vitest'
import type { VerificationItem } from '../model/dashboard.model'
import { remoteStoreOutcome, shopifyStoreOutcome } from './storeOutcome'

const shopify = (fields: Partial<VerificationItem>) =>
  ({ platform: 'shopify', status: 'canceled', ...fields }) as VerificationItem

const keys = (parts?: { key: string }[]) => parts?.map(({ key }) => key)

describe('shopifyStoreOutcome', () => {
  it('says nothing when Akeed asked Shopify for nothing', () => {
    expect(shopifyStoreOutcome(shopify({}))).toEqual({})
  })

  it('puts a verified cancellation in the tooltip', () => {
    const outcome = shopifyStoreOutcome(
      shopify({ customer_cancellation: { status: 'verified', reason: null } })
    )
    expect(keys(outcome.line)).toEqual(['status.verified'])
    expect(outcome.warning).toBeUndefined()
  })

  it('counts an applied no-reply cancellation as verified', () => {
    const outcome = shopifyStoreOutcome(
      shopify({
        cancellation_source: 'automatic_no_reply',
        cancellation_operation: { status: 'applied' },
      } as Partial<VerificationItem>)
    )
    expect(keys(outcome.line)).toEqual(['status.verified'])
  })

  it('explains a stopped cancellation without warning', () => {
    const outcome = shopifyStoreOutcome(
      shopify({ customer_cancellation: { status: 'stopped', reason: 'paid' } })
    )
    expect(keys(outcome.line)).toEqual(['status.stopped', 'reasons.paid'])
    expect(outcome.warning).toBeUndefined()
  })

  it('warns with the reason when Shopify could not cancel', () => {
    const outcome = shopifyStoreOutcome(
      shopify({
        customer_cancellation: { status: 'failed', reason: 'remote_rejected' },
      })
    )
    expect(outcome.line).toBeUndefined()
    expect(keys(outcome.warning)).toEqual(['status.failed', 'reasons.rejected'])
  })

  it('falls back to the general reason for an unknown code', () => {
    const outcome = shopifyStoreOutcome(
      shopify({ customer_cancellation: { status: 'failed', reason: 'new' } })
    )
    expect(keys(outcome.warning)).toEqual([
      'status.failed',
      'reasons.unavailable',
    ])
  })
})

describe('remoteStoreOutcome', () => {
  const sync = (fields: object) =>
    ({
      remote_sync: {
        state: 'pending',
        action: 'confirm',
        error_code: null,
        requires_assistance: false,
        retryable: false,
        updated_at: '2026-12-16T09:00:00Z',
        ...fields,
      },
    }) as unknown as VerificationItem

  it('says nothing for a source without sync', () => {
    expect(remoteStoreOutcome({ remote_sync: null } as never)).toEqual({})
  })

  it.each(['pending', 'succeeded', 'unsupported'])(
    'puts a %s update in the tooltip',
    (state) => {
      const outcome = remoteStoreOutcome(sync({ state }))
      expect(keys(outcome.line)).toEqual([`state.${state}`])
      expect(outcome.warning).toBeUndefined()
    }
  )

  it('warns with guidance when the store update failed', () => {
    const outcome = remoteStoreOutcome(
      sync({ state: 'failed', error_code: 'order_not_found' })
    )
    expect(outcome.line).toBeUndefined()
    expect(keys(outcome.warning)).toEqual([
      'state.failed',
      'guidance.orderNotFound',
    ])
  })
})
