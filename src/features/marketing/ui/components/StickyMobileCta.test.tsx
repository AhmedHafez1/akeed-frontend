import { act, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import { StickyMobileCta } from './StickyMobileCta'

function DockWithHeroAction() {
  const ctaRef = useRef<HTMLDivElement>(null)
  return (
    <>
      <div ref={ctaRef} />
      <StickyMobileCta ctaRef={ctaRef} />
    </>
  )
}

describe('StickyMobileCta', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shows the bar after the hero actions pass the top edge and keeps the same WhatsApp control', () => {
    let bottom = 100
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ bottom }) as DOMRect
    )
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
    renderMarketing(<DockWithHeroAction />, 'en')

    const whatsapp = screen.getByRole('button', {
      name: 'Try it on your phone first',
    })
    const bar = document.querySelector('[data-mobile-cta-bar]')
    expect(bar?.hasAttribute('inert')).toBe(true)

    bottom = 1
    act(() => window.dispatchEvent(new Event('scroll')))
    expect(bar?.hasAttribute('inert')).toBe(true)

    bottom = 0
    act(() => window.dispatchEvent(new Event('scroll')))
    expect(bar?.hasAttribute('inert')).toBe(false)
    expect(screen.getByRole('link', { name: 'Start free' })).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Try it on your phone first' })
    ).toBe(whatsapp)

    bottom = 1
    act(() => window.dispatchEvent(new Event('scroll')))
    expect(bar?.hasAttribute('inert')).toBe(true)
    expect(
      screen.getByRole('button', { name: 'Try it on your phone first' })
    ).toBe(whatsapp)
  })
})
