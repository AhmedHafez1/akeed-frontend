import { describe, expect, it } from 'vitest'
import { isMarkedInList, resolveCustomerRecord } from './customerRecord'

const history = (
  other_orders: number,
  confirmed: number,
  canceled: number,
  no_reply = 0,
  other_stores?: number
) => ({ other_orders, confirmed, canceled, no_reply, other_stores })

describe('resolveCustomerRecord', () => {
  it('is nothing for a row with no history', () => {
    expect(resolveCustomerRecord(null)).toBeNull()
    expect(resolveCustomerRecord(undefined)).toBeNull()
  })

  it('reads a first order as a new customer', () => {
    expect(resolveCustomerRecord(history(0, 0, 0))?.kind).toBe('new')
  })

  it('trusts a customer with two or more confirmed orders and no risk', () => {
    expect(resolveCustomerRecord(history(4, 3, 1))).toMatchObject({
      kind: 'trusted',
      confirmed: 3,
      unconfirmed: 1,
    })
    expect(resolveCustomerRecord(history(2, 2, 0))?.kind).toBe('trusted')
  })

  it('does not trust a single confirmed order', () => {
    expect(resolveCustomerRecord(history(1, 1, 0))?.kind).toBe('returning')
    expect(resolveCustomerRecord(history(3, 1, 0))?.kind).toBe('returning')
  })

  it('flags a customer who let down as many orders as they confirmed', () => {
    expect(resolveCustomerRecord(history(2, 1, 1))?.kind).toBe('risk')
    expect(resolveCustomerRecord(history(4, 2, 1, 1))?.kind).toBe('risk')
    expect(resolveCustomerRecord(history(3, 0, 1, 2))).toMatchObject({
      kind: 'risk',
      unconfirmed: 3,
    })
  })

  it('does not flag a single canceled or unanswered order', () => {
    expect(resolveCustomerRecord(history(1, 0, 1))?.kind).toBe('returning')
    expect(resolveCustomerRecord(history(1, 0, 0, 1))?.kind).toBe('returning')
    expect(resolveCustomerRecord(history(3, 0, 1))?.kind).toBe('returning')
    expect(resolveCustomerRecord(history(2, 0, 2))?.kind).toBe('risk')
  })

  it('reads other orders with no outcome yet as returning', () => {
    expect(resolveCustomerRecord(history(2, 0, 0))?.kind).toBe('returning')
  })

  it('carries the number of other Akeed stores, 0 when absent', () => {
    expect(resolveCustomerRecord(history(7, 3, 2, 2, 2))?.otherStores).toBe(2)
    expect(resolveCustomerRecord(history(7, 3, 2, 2))?.otherStores).toBe(0)
  })
})

describe('isMarkedInList', () => {
  it('marks only high risk and trusted customers', () => {
    expect(isMarkedInList('risk')).toBe(true)
    expect(isMarkedInList('trusted')).toBe(true)
    expect(isMarkedInList('new')).toBe(false)
    expect(isMarkedInList('returning')).toBe(false)
  })
})
