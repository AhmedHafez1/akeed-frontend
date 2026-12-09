import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import Outcomes from './Outcomes'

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

const outcomes = () => screen.getAllByRole('listitem')
const titles = () =>
  outcomes().map((item) => item.querySelector('h3')?.textContent)

describe('Outcomes', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('names the request, the four answers and what to do next', () => {
    renderMarketing(<Outcomes />, 'en')

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Every order. A clear decision.'
    )
    expect(screen.getByText('Confirmation request')).toBeTruthy()
    expect(titles()).toEqual([
      'Confirmed',
      'Canceled',
      'No response',
      'Change requested',
    ])
    expect(outcomes()[0].textContent).toContain('Ready to ship')
    expect(outcomes()[1].textContent).toContain('Do not ship')
    expect(outcomes()[2].textContent).toContain('Remind, then decide')
    expect(outcomes()[3].textContent).toContain('Contact the customer')
  })

  it('presents alternatives, not numbered steps', () => {
    renderMarketing(<Outcomes />, 'en')

    expect(screen.getByRole('list').tagName).toBe('UL')
    for (const item of outcomes()) {
      expect(item.textContent).not.toMatch(/\d/)
    }
  })

  it('does not claim a customer cancel cancels the order in the store', () => {
    renderMarketing(<Outcomes />, 'en')

    expect(outcomes()[1].textContent).not.toMatch(/cancels the order in/i)
  })

  it('renders in Arabic', () => {
    renderMarketing(<Outcomes />, 'ar')

    expect(screen.getByText('أربع نتائج محتملة')).toBeTruthy()
    expect(screen.getByText('طلب التأكيد')).toBeTruthy()
    expect(titles()).toEqual([
      'تم التأكيد',
      'تم الإلغاء',
      'لا يوجد رد',
      'طلب تعديل',
    ])
  })

  it('holds the tree until it is on screen', () => {
    const { container } = renderMarketing(<Outcomes />, 'en')

    expect(
      container.querySelector('.otc-tree')?.getAttribute('data-play')
    ).toBe('false')
  })

  it('plays the tree once it is on screen', () => {
    vi.stubGlobal('IntersectionObserver', VisibleIntersectionObserver)
    const { container } = renderMarketing(<Outcomes />, 'en')

    expect(
      container.querySelector('.otc-tree')?.getAttribute('data-play')
    ).toBe('true')
  })
})
