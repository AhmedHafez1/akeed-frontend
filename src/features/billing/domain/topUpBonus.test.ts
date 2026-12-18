import { describe, expect, it } from 'vitest'
import { bonusCreditsFor, bonusPercentFor, nextBonusTier } from './topUpBonus'

const tiers = [
  { minTotalMinor: 50_000, percent: 4 },
  { minTotalMinor: 100_000, percent: 8 },
  { minTotalMinor: 200_000, percent: 10 },
  { minTotalMinor: 500_000, percent: 12 },
]
const price = { creditsPerMessage: 2 }
/** Displayed credits for an amount in pounds, at EGP 0.50 each. */
const credits = (pounds: number) => pounds * 2

describe('top-up bonus', () => {
  it('earns each tier from its first pound, matching the server', () => {
    const cases: [number, number, number][] = [
      [450, 0, 0],
      [500, 4, 20],
      [950, 4, 38],
      [1000, 8, 80],
      [1950, 8, 156],
      [2000, 10, 200],
      [4950, 10, 495],
      [5000, 12, 600],
    ]
    for (const [pounds, percent, messages] of cases) {
      expect(bonusPercentFor(pounds * 100, tiers)).toBe(percent)
      expect(bonusCreditsFor(credits(pounds), pounds * 100, tiers, price)).toBe(
        messages * 2
      )
    }
  })

  it('rounds the bonus down to whole messages', () => {
    // EGP 525 at 4% is 21 messages; EGP 512.5 would be 20.5, so 20.
    expect(bonusCreditsFor(1050, 52_500, tiers, price)).toBe(42)
    expect(bonusCreditsFor(1025, 51_250, tiers, price)).toBe(40)
  })

  it('earns nothing for an invalid amount or without tiers', () => {
    expect(bonusCreditsFor(0, 0, tiers, price)).toBe(0)
    expect(bonusCreditsFor(10.5, 50_000, tiers, price)).toBe(0)
    expect(bonusCreditsFor(1000, 50_000, [], price)).toBe(0)
  })

  it('names the next tier, or none at the top', () => {
    expect(nextBonusTier(10_000, tiers)).toEqual(tiers[0])
    expect(nextBonusTier(50_000, tiers)).toEqual(tiers[1])
    expect(nextBonusTier(500_000, tiers)).toBeNull()
  })
})
