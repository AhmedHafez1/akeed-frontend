import { describe, expect, it } from 'vitest'
import { activationRefetchInterval } from './activationQueries'

const NOW = Date.parse('2026-12-07T12:00:00.000Z')

describe('activationRefetchInterval', () => {
  it('does not poll without a paid-through date', () => {
    expect(activationRefetchInterval(undefined, NOW)).toBe(false)
    expect(activationRefetchInterval(null, NOW)).toBe(false)
  })

  it('does not poll once the paid period has ended', () => {
    expect(activationRefetchInterval('2026-12-07T11:59:59.000Z', NOW)).toBe(
      false
    )
    expect(activationRefetchInterval('not a date', NOW)).toBe(false)
  })

  it('re-reads just after the paid period ends', () => {
    expect(activationRefetchInterval('2026-12-07T12:05:00.000Z', NOW)).toBe(
      5 * 60 * 1000 + 100
    )
  })

  it('caps a distant end at one day', () => {
    expect(activationRefetchInterval('2027-02-01T00:00:00.000Z', NOW)).toBe(
      24 * 60 * 60 * 1000
    )
  })
})
