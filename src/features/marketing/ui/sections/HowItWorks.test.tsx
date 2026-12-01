import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import HowItWorks from './HowItWorks'

class VisibleIntersectionObserver {
  constructor(
    private callback: (entries: Partial<IntersectionObserverEntry>[]) => void
  ) {}
  observe(target: Element) {
    this.callback([{ isIntersecting: true, target, intersectionRatio: 1 }])
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

const steps = () => screen.getAllByRole('listitem')
const titles = () =>
  steps().map((step) => step.querySelector('h3')?.textContent)
const playing = () => steps().map((step) => step.getAttribute('data-play'))

describe('HowItWorks', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('tells the flow in three ordered steps', () => {
    renderMarketing(<HowItWorks />, 'en')

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Three steps. We handle the rest.'
    )
    expect(titles()).toEqual([
      'Receive a new order',
      'Customer confirms on WhatsApp',
      'Ship only confirmed orders',
    ])
    expect(steps()[1].textContent).toContain('Confirm Order')
  })

  it('renders in Arabic with the Arabic confirm label', () => {
    renderMarketing(<HowItWorks />, 'ar')

    expect(titles()).toEqual([
      'يصلك طلب جديد',
      'العميل يؤكد عبر واتساب',
      'اشحن الطلبات المؤكدة فقط',
    ])
    expect(steps()[1].textContent).toContain('تأكيد الطلب')
  })

  it('keeps the heading on the type scale when centred', () => {
    renderMarketing(<HowItWorks />, 'en')
    const heading = screen.getByRole('heading', { level: 2 })

    expect(heading.className).toContain('text-h1')
    expect(heading.nextElementSibling?.className).toContain('text-lead')
  })

  it('names no store platform', () => {
    const { container } = renderMarketing(<HowItWorks />, 'en')

    expect(container.innerHTML).not.toMatch(
      /shopify|woocommerce|easy\s?orders|salla|zid/i
    )
    expect(container.querySelector('img')).toBeNull()
  })

  it('holds each step until its art is on screen', () => {
    renderMarketing(<HowItWorks />, 'en')

    expect(playing()).toEqual(['false', 'false', 'false'])
  })

  it('plays the steps once they are on screen', () => {
    vi.stubGlobal('IntersectionObserver', VisibleIntersectionObserver)
    renderMarketing(<HowItWorks />, 'en')

    expect(playing()).toEqual(['true', 'true', 'true'])
  })
})
