import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import { ProcessedOrdersCounter } from './ProcessedOrdersCounter'

let reduceMotion = false
vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reduceMotion,
}))

const observers: Array<
  (entries: Partial<IntersectionObserverEntry>[]) => void
> = []

class FakeIntersectionObserver {
  constructor(
    callback: (entries: Partial<IntersectionObserverEntry>[]) => void
  ) {
    observers.push(callback)
  }
  observe(target: Element) {
    for (const callback of observers) {
      callback([{ isIntersecting: true, target, intersectionRatio: 1 }])
    }
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

const shownNumber = (stat: 'orders' | 'stores' = 'orders') =>
  document.querySelector(`[data-stat="${stat}"]`)?.textContent

const digits = (stat: 'orders' | 'stores') =>
  Number(shownNumber(stat)?.replace(/\D/g, ''))

describe('ProcessedOrdersCounter', () => {
  beforeEach(() => {
    observers.length = 0
    reduceMotion = false
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    vi.useFakeTimers({
      toFake: [
        'requestAnimationFrame',
        'performance',
        'Date',
        'setTimeout',
        'clearTimeout',
      ],
    })
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('counts both numbers up to the real totals once visible', () => {
    renderMarketing(<ProcessedOrdersCounter total={12500} stores={930} />, 'en')

    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(digits('orders')).toBeGreaterThan(0)
    expect(digits('orders')).toBeLessThan(12500)
    expect(digits('stores')).toBeGreaterThan(0)
    expect(digits('stores')).toBeLessThan(930)

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(shownNumber('orders')).toBe('12,500')
    expect(shownNumber('stores')).toBe('930')
    expect(screen.getByText('COD orders processed')).toBeTruthy()
    expect(screen.getByText('stores connected to Akeed')).toBeTruthy()
  })

  it('puts the stores before the orders', () => {
    renderMarketing(<ProcessedOrdersCounter total={12500} stores={93} />, 'en')

    const order = Array.from(
      document.querySelectorAll<HTMLElement>('[data-stat]'),
      (element) => element.dataset.stat
    )
    expect(order).toEqual(['stores', 'orders'])
  })

  it('shows only the orders when the stores were not counted', () => {
    renderMarketing(
      <ProcessedOrdersCounter total={12500} stores={null} />,
      'en'
    )

    expect(document.querySelector('[data-stat="stores"]')).toBeNull()
    expect(screen.queryByText('stores connected to Akeed')).toBeNull()
    expect(screen.getByText('COD orders processed')).toBeTruthy()
  })

  it.each([1, 5, 93, 100])(
    'uses the approved Arabic copy for %i stores',
    (stores) => {
      renderMarketing(
        <ProcessedOrdersCounter total={12500} stores={stores} />,
        'ar'
      )

      expect(screen.getByText('متجر متصل بأكيد')).toBeTruthy()
      expect(screen.getByText('انضم إلى المتاجر التي تستخدم أكيد')).toBeTruthy()
      expect(screen.getByText('طلب عبر أكيد')).toBeTruthy()
    }
  )

  it('stops indicating freshness when the snapshot expires without hiding the total', () => {
    reduceMotion = true
    renderMarketing(
      <ProcessedOrdersCounter total={12500} asOf="2026-11-30T09:45:01Z" />,
      'en'
    )
    expect(document.querySelector('[data-stat-fresh]')).toBeTruthy()

    act(() => vi.advanceTimersByTime(1000))

    expect(document.querySelector('[data-stat-fresh]')).toBeNull()
    expect(shownNumber('orders')).toBe('12,500')
  })

  it.each([null, 'invalid', '2026-11-30T09:44:59Z'])(
    'keeps the number without a fresh timestamp (%s)',
    (asOf) => {
      reduceMotion = true
      renderMarketing(
        <ProcessedOrdersCounter total={12500} asOf={asOf} />,
        'en'
      )
      expect(document.querySelector('[data-stat-fresh]')).toBeNull()
      expect(shownNumber('orders')).toBe('12,500')
    }
  )

  it('shows the totals at once when motion is reduced', () => {
    reduceMotion = true
    renderMarketing(<ProcessedOrdersCounter total={12500} stores={93} />, 'en')

    expect(shownNumber('orders')).toBe('12,500')
    expect(shownNumber('stores')).toBe('93')
  })

  it('gives assistive tech the real totals, not the moving numbers', () => {
    renderMarketing(<ProcessedOrdersCounter total={12500} stores={93} />, 'en')

    const spoken = Array.from(
      document.querySelectorAll('.sr-only'),
      (element) => element.textContent?.trim()
    )
    expect(spoken).toEqual(['93', '12,500'])
  })
})
