import { describe, expect, it } from 'vitest'
import { clampToSlider, sanitizeMessageCount } from './messageEstimate'

const digits = (zero: number, value: string) =>
  Array.from(value, (d) => String.fromCharCode(zero + Number(d))).join('')

describe('sanitizeMessageCount', () => {
  it('keeps digits only, without leading zeroes', () => {
    expect(sanitizeMessageCount('1,200 messages')).toBe('1200')
    expect(sanitizeMessageCount('007')).toBe('7')
    expect(sanitizeMessageCount('-')).toBe('')
  })

  it('reads Arabic and Urdu digits', () => {
    expect(sanitizeMessageCount(digits(0x0660, '1590'))).toBe('1590')
    expect(sanitizeMessageCount(digits(0x06f0, '2480'))).toBe('2480')
  })

  it('caps absurd volumes', () => {
    expect(sanitizeMessageCount('9'.repeat(30))).toBe('100000')
  })
})

describe('clampToSlider', () => {
  it('holds the slider inside its range', () => {
    expect(clampToSlider(0)).toBe(100)
    expect(clampToSlider(750)).toBe(750)
    expect(clampToSlider(80000)).toBe(5000)
  })
})
