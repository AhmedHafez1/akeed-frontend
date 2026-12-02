import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import ar from '../../../../../public/messages/ar.json'
import en from '../../../../../public/messages/en.json'
import Pricing from './Pricing'

const own = en.pricing_credits.own_number
const text = () => document.body.textContent ?? ''

describe('Pricing', () => {
  it('shows only the credit model while the own-number promotion is off', () => {
    renderMarketing(<Pricing showOwnNumber={false} />, 'en')

    expect(
      screen.getByText('per message').previousElementSibling?.textContent
    ).toBe('EGP1')
    expect(text()).toContain('Covers 50–100 orders')
    expect(text()).not.toContain('Failed sends are refunded')
    expect(text()).not.toContain(own.from_yours)
    expect(text()).not.toContain(own.meta_note)
    expect(text()).not.toContain(own.fact_title)
    expect(text()).not.toContain("messages from Akeed's number")
    expect(text()).not.toContain('20,000')
    expect(
      screen.getByRole('link', { name: /See plans on Shopify/ })
    ).toBeTruthy()
  })

  it('defaults to the public switch, which is off in tests', () => {
    renderMarketing(<Pricing />, 'en')
    expect(text()).not.toContain(own.from_yours)
  })

  it('leads with the own-number rate and shows both rates below it', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')
    const unit = screen.getByText('per message from your own number')
    expect(unit.previousElementSibling?.textContent).toBe('EGP0.5')

    expect(screen.getByText(own.from_akeed)).toBeTruthy()
    expect(screen.getByText(own.from_yours)).toBeTruthy()
    expect(screen.getByText('EGP 1', { selector: 'bdi' })).toBeTruthy()
    expect(screen.getByText('EGP 0.5', { selector: 'bdi' })).toBeTruthy()
    expect(screen.getByText(own.saving)).toBeTruthy()
    expect(screen.getByText(own.meta_note)).toBeTruthy()
    expect(screen.getByText(own.fact_title)).toBeTruthy()
  })

  it('quotes both coverage figures for the slider amount instead of orders', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    expect(text()).toContain("About 100 messages from Akeed's number")
    expect(text()).toContain('or 200 from your own number')
    expect(text()).not.toContain('Covers 50–100 orders')
  })

  it('lists each Shopify plan as two separate allowances', () => {
    renderMarketing(<Pricing showOwnNumber />, 'en')

    for (const [akeed, ownCount] of [
      ['40', '100'],
      ['Up to 400', '2,000'],
      ['1,000', '5,000'],
      ['2,500', '20,000'],
    ]) {
      expect(text()).toContain(`${akeed} messages from Akeed's number`)
      expect(text()).toContain(`${ownCount} more from your own number`)
    }
    expect(screen.getAllByText('Varies by country')).toHaveLength(1)
    expect(text()).toContain('Your first 40 messages are free.')
    expect(screen.getByText('One-time')).toBeTruthy()
    expect(screen.getAllByText('Every month')).toHaveLength(3)
    expect(screen.getByText(own.shopify_note)).toBeTruthy()
    expect(screen.getByText('Scale')).toBeTruthy()
  })

  it('renders the promotion in Arabic', () => {
    renderMarketing(<Pricing showOwnNumber />, 'ar')

    const arOwn = ar.pricing_credits.own_number
    const unit = screen.getByText(arOwn.headline_unit)
    expect(unit.previousElementSibling?.textContent).toBe('0.5ج.م')
    expect(screen.getByText(arOwn.from_yours)).toBeTruthy()
    expect(screen.getByText(arOwn.meta_note)).toBeTruthy()
    expect(screen.getByText(arOwn.shopify_note)).toBeTruthy()
    // Western digits, the approved own-number figures.
    for (const ownCount of ['100', '2,000', '5,000', '20,000'])
      expect(text()).toContain(ownCount)
    expect(text()).not.toContain('7,500')
  })
})
