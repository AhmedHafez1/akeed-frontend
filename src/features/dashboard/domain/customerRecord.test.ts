import { describe, expect, it } from 'vitest'
import { resolveCustomerRecord } from './customerRecord'

describe('resolveCustomerRecord', () => {
  it.each([
    [2, 1, 0, 'risky'],
    [3, 0, 1, 'trusted'],
    [2, 1, 1, 'risky'],
    [2, 0, 0, 'trusted'],
    [0, 0, 2, 'risky'],
    [1, 0, 0, null],
    [0, 1, 0, null],
    [0, 0, 1, null],
  ] as const)(
    'with %i confirmed, %i refused and %i unanswered gives %s',
    (confirmed, refused, no_reply, kind) => {
      expect(
        resolveCustomerRecord({ confirmed, refused, no_reply, other_stores: 0 })
      ).toEqual({
        kind,
        confirmed,
        total: confirmed + refused + no_reply,
        otherStores: 0,
      })
    }
  )
  it('omits missing or empty history', () => {
    expect(resolveCustomerRecord(null)).toBeNull()
    expect(resolveCustomerRecord(undefined)).toBeNull()
    expect(
      resolveCustomerRecord({
        confirmed: 0,
        refused: 0,
        no_reply: 0,
        other_stores: 0,
      })
    ).toBeNull()
  })
})
