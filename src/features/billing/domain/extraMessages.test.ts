import { describe, expect, it } from 'vitest'
import {
  capInputText,
  extraMessagesBanner,
  extraMessagesCarryOn,
  formatUsdMicros,
  isExtraMessagesWaiting,
  isPausedBanner,
  messagesForCap,
  parseCapInput,
} from './extraMessages'
import { extraMessagesView } from '@/features/billing/testing/extraMessagesFixture'

const LIMITS = { minMicros: 1_000_000, maxMicros: 100_000_000 }

describe('extra-message amounts', () => {
  it('formats dollars, cents and per-message rates', () => {
    expect(formatUsdMicros(25_000_000)).toBe('$25')
    expect(formatUsdMicros(22_500_000)).toBe('$22.50')
    expect(formatUsdMicros(30_000)).toBe('$0.03')
    expect(formatUsdMicros(25_000)).toBe('$0.025')
    expect(formatUsdMicros(1_250_000_000)).toBe('$1,250')
  })

  it('turns a limit into messages at a rate', () => {
    expect(messagesForCap(25_000_000, 25_000)).toBe(1000)
    expect(messagesForCap(10_000_000, 30_000)).toBe(333)
    expect(messagesForCap(10_000_000, 0)).toBe(0)
  })

  it('reads a typed limit in whole cents within the range', () => {
    expect(parseCapInput('25', LIMITS)).toEqual({ capMicros: 25_000_000 })
    expect(parseCapInput(' $12.5 ', LIMITS)).toEqual({ capMicros: 12_500_000 })
    expect(parseCapInput('', LIMITS)).toEqual({ problem: 'missing' })
    expect(parseCapInput('ten', LIMITS)).toEqual({ problem: 'missing' })
    expect(parseCapInput('12.505', LIMITS)).toEqual({ problem: 'cents' })
    expect(parseCapInput('0.99', LIMITS)).toEqual({ problem: 'belowMinimum' })
    expect(parseCapInput('100.01', LIMITS)).toEqual({ problem: 'aboveMax' })
    expect(parseCapInput('100', LIMITS)).toEqual({ capMicros: 100_000_000 })
  })

  it('starts the field from a limit', () => {
    expect(capInputText(25_000_000)).toBe('25')
    expect(capInputText(12_500_000)).toBe('12.50')
    expect(capInputText(1_200_000_000)).toBe('1200')
  })
})

describe('extraMessagesBanner', () => {
  it('shows nothing outside the rollout, without the meter or in a trial', () => {
    expect(extraMessagesBanner(null)).toBeNull()
    const usedUp = { allowanceUsed: 1000 }
    expect(
      extraMessagesBanner(extraMessagesView({ offered: false }, usedUp))
    ).toBeNull()
    expect(
      extraMessagesBanner(extraMessagesView({ metered: false }, usedUp))
    ).toBeNull()
    expect(
      extraMessagesBanner(extraMessagesView({ inTrial: true }, usedUp))
    ).toBeNull()
  })

  it('says held orders wait for Shopify when switched on before the meter shows', () => {
    const on = { enabled: true, capMicros: 10_000_000, metered: false }
    expect(isExtraMessagesWaiting(extraMessagesView(on))).toBe(true)
    expect(extraMessagesCarryOn(extraMessagesView(on))).toBe(false)
    expect(
      extraMessagesBanner(extraMessagesView(on, { allowanceUsed: 1000 }))
    ).toBe('waiting')
    expect(
      extraMessagesBanner(extraMessagesView(on, { allowanceUsed: 900 }))
    ).toBeNull()
    expect(isPausedBanner('waiting')).toBe(true)
    const confirmed = { ...on, metered: true }
    expect(isExtraMessagesWaiting(extraMessagesView(confirmed))).toBe(false)
    expect(extraMessagesCarryOn(extraMessagesView(confirmed))).toBe(true)
  })

  it('offers from 80% while off, once per period', () => {
    expect(
      extraMessagesBanner(extraMessagesView({}, { allowanceUsed: 799 }))
    ).toBeNull()
    expect(
      extraMessagesBanner(extraMessagesView({}, { allowanceUsed: 800 }))
    ).toBe('offer')
    expect(
      extraMessagesBanner(
        extraMessagesView(
          { promptDismissedAt: '2026-12-05T10:00:00.000Z' },
          { allowanceUsed: 900 }
        )
      )
    ).toBeNull()
    expect(
      extraMessagesBanner(
        extraMessagesView(
          { promptDismissedAt: '2026-11-20T10:00:00.000Z' },
          { allowanceUsed: 900 }
        )
      )
    ).toBe('offer')
  })

  it('says confirmations are paused when the plan is used up and off', () => {
    const kind = extraMessagesBanner(
      extraMessagesView(
        { promptDismissedAt: '2026-12-05T10:00:00.000Z' },
        { allowanceUsed: 1000 }
      )
    )
    expect(kind).toBe('off')
    expect(isPausedBanner(kind)).toBe(true)
  })

  it('warns near the limit and pauses when the next message would pass it', () => {
    const on = {
      enabled: true,
      capMicros: 25_000_000,
      consentedRateMicros: 25_000,
    }
    const used = { allowanceUsed: 1000 }
    expect(
      extraMessagesBanner(
        extraMessagesView(on, { ...used, count: 10, micros: 250_000 })
      )
    ).toBeNull()
    expect(
      extraMessagesBanner(
        extraMessagesView(on, { ...used, count: 900, micros: 22_500_000 })
      )
    ).toBe('near')
    expect(
      extraMessagesBanner(
        extraMessagesView(on, { ...used, count: 999, micros: 24_975_000 })
      )
    ).toBe('near')
    expect(
      extraMessagesBanner(
        extraMessagesView(on, { ...used, count: 1000, micros: 25_000_000 })
      )
    ).toBe('cap')
    expect(isPausedBanner('near')).toBe(false)
  })

  it('asks for the raised rate only once the plan is used up', () => {
    const raised = {
      enabled: true,
      capMicros: 25_000_000,
      consentedRateMicros: 20_000,
      needsConsent: true,
    }
    expect(extraMessagesBanner(extraMessagesView(raised))).toBeNull()
    expect(
      extraMessagesBanner(extraMessagesView(raised, { allowanceUsed: 1000 }))
    ).toBe('rate')
  })
})
