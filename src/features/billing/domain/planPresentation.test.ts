import { describe, expect, it } from 'vitest'
import {
  PLAN_NAME_KEYS,
  formatMessageCount,
  isolateLtr,
  planOffer,
} from './planPresentation'
import { SHOPIFY_PLAN_IDS } from './shopifyPlans'
import ar from '../../../../public/messages/ar.json'
import en from '../../../../public/messages/en.json'

describe('plan offers', () => {
  it('sells Lite as exact orders and the others as "up to"', () => {
    expect(planOffer('lite', { showsOwnNumber: true })?.exact).toBe(true)
    for (const id of ['basic', 'pro', 'business'] as const)
      expect(planOffer(id, { showsOwnNumber: true })?.exact).toBe(false)
  })

  it('lists what each plan adds to the plan below it', () => {
    expect(planOffer('lite', { showsOwnNumber: true })).toMatchObject({
      includes: null,
      items: ['confirmation', 'branding', 'tags', 'dashboard'],
    })
    expect(planOffer('basic', { showsOwnNumber: true })).toMatchObject({
      includes: 'lite',
      items: ['reminders', 'thankYou', 'deposits', 'ownNumber'],
    })
    expect(planOffer('pro', { showsOwnNumber: true })).toMatchObject({
      includes: 'basic',
      items: ['shipping', 'unlimited'],
    })
    expect(planOffer('business', { showsOwnNumber: true })).toMatchObject({
      includes: 'pro',
      items: ['priority', 'unlimited'],
    })
    expect(planOffer('starter', { showsOwnNumber: true })).toBeNull()
  })

  it('leaves out own-number lines while the store is not offered its number', () => {
    expect(planOffer('basic', { showsOwnNumber: false })?.items).toEqual([
      'reminders',
      'thankYou',
      'deposits',
    ])
    expect(planOffer('business', { showsOwnNumber: false })?.items).toEqual([
      'priority',
    ])
  })

  it.each([
    ['ar', ar],
    ['en', en],
  ])('has %s copy for every plan name and feature line', (_, messages) => {
    for (const id of SHOPIFY_PLAN_IDS) {
      expect(
        messages.embeddedOnboarding[
          PLAN_NAME_KEYS[id] as keyof typeof messages.embeddedOnboarding
        ]
      ).toBeTruthy()
      const offer = planOffer(id, { showsOwnNumber: true })
      for (const item of offer?.items ?? [])
        expect(
          messages.billing.embeddedPlans.planFeatures[
            item as keyof typeof messages.billing.embeddedPlans.planFeatures
          ]
        ).toBeTruthy()
    }
  })
})

describe('formatting', () => {
  it('uses Western digits and thousands separators', () => {
    expect(formatMessageCount(2500)).toBe('2,500')
  })

  it('wraps a price in a left-to-right isolate', () => {
    const isolated = isolateLtr('US$ 9.99')
    expect(isolated.charCodeAt(0)).toBe(0x2066)
    expect(isolated.charCodeAt(isolated.length - 1)).toBe(0x2069)
    expect(isolated.slice(1, -1)).toBe('US$ 9.99')
  })
})
