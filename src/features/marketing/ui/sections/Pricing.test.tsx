import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import ar from '../../../../../public/messages/ar.json'
import en from '../../../../../public/messages/en.json'
import Pricing from './Pricing'

const copy = en.pricing_credits
const text = () => document.body.textContent ?? ''
const estimate = (key: 'akeed' | 'own') =>
  screen.queryByTestId(`estimate-${key}`)?.textContent
const volume = () => screen.getByRole('textbox') as HTMLInputElement
const slider = () => screen.getByRole('slider') as HTMLInputElement

function stubAnalytics() {
  const gtag = vi.fn()
  window.gtag = gtag
  return gtag
}

describe('Pricing', () => {
  afterEach(() => {
    delete window.gtag
    vi.unstubAllGlobals()
  })

  it('offers pay as you go with both numbers and the Meta charge beside the price', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    expect(screen.getByText(copy.account_title)).toBeTruthy()
    expect(text()).toContain('40 free messages when you sign up')
    expect(
      screen.getByText(copy.per_message).previousElementSibling?.textContent
    ).toBe('EGP1')
    expect(
      screen.getByText(copy.own_unit).previousElementSibling?.textContent
    ).toBe('EGP0.5')
    expect(
      screen.getByText(copy.own_unit).nextElementSibling?.textContent
    ).toBe(copy.meta_note)
  })

  it('leaves the own number out while its public switch is off', () => {
    renderMarketing(<Pricing />, 'en')

    expect(text()).not.toContain(copy.own_title)
    expect(text()).not.toContain(copy.meta_note)
    expect(text()).not.toContain('EGP0.5')
    expect(estimate('own')).toBeUndefined()
    expect(estimate('akeed')).toBe('EGP 500')
  })

  it('points to Shopify without naming a plan, price or free allowance', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    const link = screen.getByRole('link', { name: copy.shopify_cta })
    expect(link.getAttribute('href')).toContain(
      'https://apps.shopify.com/akeed'
    )
    expect(text()).toContain(copy.shopify_bill)
    for (const removed of ['Starter', 'Scale', '20,000', '40 messages'])
      expect(text()).not.toContain(removed)
  })

  it.each([
    ['100', 'EGP 100', 'EGP 50'],
    ['500', 'EGP 500', 'EGP 250'],
    ['1700', 'EGP 1,700', 'EGP 850'],
    ['5000', 'EGP 5,000', 'EGP 2,500'],
    ['25000', 'EGP 25,000', 'EGP 12,500'],
    ['1', 'EGP 1', 'EGP 0.5'],
    ['999999999', 'EGP 100,000', 'EGP 50,000'],
  ])('prices %s typed messages', (typed, akeed, own) => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    fireEvent.change(volume(), { target: { value: typed } })

    expect(estimate('akeed')).toBe(akeed)
    expect(estimate('own')).toBe(own)
  })

  it('keeps the slider and the number in step, without capping typed volumes', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    fireEvent.change(slider(), { target: { value: '1200' } })
    expect(volume().value).toBe('1200')
    expect(estimate('akeed')).toBe('EGP 1,200')

    fireEvent.change(volume(), { target: { value: '8000' } })
    expect(slider().value).toBe('5000')
    expect(estimate('akeed')).toBe('EGP 8,000')
  })

  it('returns an emptied number to the starting volume', () => {
    renderMarketing(<Pricing />, 'en')

    fireEvent.change(volume(), { target: { value: '' } })
    expect(estimate('akeed')).toBe('EGP 0')
    fireEvent.blur(volume())
    expect(volume().value).toBe('500')
  })

  it('says what the estimate leaves out', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    expect(text()).toContain('not per order, and reminders count too')
    expect(text()).toContain('Free messages are not deducted')
    expect(text()).toContain('Minimum top-up EGP 100.')
    expect(text()).toContain(copy.result_own_note)
  })

  it('reads in Arabic with Western digits, Arabic typing included', () => {
    renderMarketing(<Pricing showOwnNumber />, 'ar')

    expect(screen.getByText(ar.pricing_credits.meta_note)).toBeTruthy()
    // U+0662 U+0660 U+0660: two hundred in Arabic-Indic digits.
    fireEvent.change(volume(), {
      target: { value: String.fromCharCode(0x0662, 0x0660, 0x0660) },
    })
    expect(volume().value).toBe('200')
    expect(estimate('akeed')).toBe('200 ج.م')
    expect(estimate('own')).toBe('100 ج.م')
  })

  it('reports calculator use once and each of the two clicks', () => {
    const gtag = stubAnalytics()
    renderMarketing(<Pricing showOwnNumber />, 'en')

    fireEvent.change(slider(), { target: { value: '600' } })
    fireEvent.change(slider(), { target: { value: '700' } })
    fireEvent.change(volume(), { target: { value: '800' } })
    fireEvent.click(screen.getByRole('link', { name: copy.cta }))
    fireEvent.click(screen.getByRole('link', { name: copy.shopify_cta }))

    expect(gtag.mock.calls.map((call) => call[1])).toEqual([
      'pricing_calculator_used',
      'pricing_signup_clicked',
      'pricing_shopify_listing_clicked',
    ])
  })

  it('reports the section as viewed the first time it is on screen', () => {
    const gtag = stubAnalytics()
    let report: IntersectionObserverCallback = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = callback
        }
        observe() {}
        unobserve() {}
        disconnect = disconnect
      }
    )
    renderMarketing(<Pricing />, 'en')
    expect(gtag).not.toHaveBeenCalled()

    report(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver
    )

    expect(disconnect).toHaveBeenCalled()
    expect(gtag).toHaveBeenCalledExactlyOnceWith(
      'event',
      'pricing_section_viewed',
      {}
    )
  })
})
