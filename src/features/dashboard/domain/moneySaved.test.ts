import { describe, expect, it } from 'vitest'
import { moneySavedView, parseRefusedOrderCost } from './moneySaved'

describe('parseRefusedOrderCost', () => {
  it.each([
    ['80', 80],
    [' 95.5 ', 95.5],
    ['1,25', 1.25],
    ['٩٥', 95],
    ['۸۰', 80],
    ['٩٥٫٥', 95.5],
    ['1000000', 1_000_000],
    ['0.125', 0.125],
  ])('reads %j as %d', (text, value) => {
    expect(parseRefusedOrderCost(text)).toBe(value)
  })

  it.each(['', '0', '-5', 'abc', '1.2345', '1000001', '1e3', '80 EGP'])(
    'refuses %j',
    (text) => {
      expect(parseRefusedOrderCost(text)).toBeNull()
    }
  )
})

describe('moneySavedView', () => {
  it('shows the amount, marked as an estimate for a default cost', () => {
    expect(
      moneySavedView({
        orders: 60,
        cost: { amount: 80, currency: 'EGP', source: 'default' },
        amount: 4800,
        currency: 'EGP',
      })
    ).toEqual({
      kind: 'amount',
      amount: 4800,
      currency: 'EGP',
      orders: 60,
      perOrder: 80,
      estimate: true,
    })
  })

  it('asks for the cost when there is none', () => {
    expect(
      moneySavedView({ orders: 7, cost: null, amount: null, currency: 'USD' })
    ).toEqual({ kind: 'askCost', orders: 7, currency: 'USD' })
  })
})
