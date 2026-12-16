import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import type { TipCardView } from '@/features/tips'
import { useHeaderPanels } from '../../../../domain/useHeaderPanels'
import type { MessageUsageView } from '../../../../model/messageUsage.model'
import { renderEmbedded } from '../embeddedTestUtils'
import { HeaderTools } from './HeaderTools'

const warning: MessageUsageView = {
  kind: 'known',
  used: 25,
  limit: 30,
  remaining: 5,
  fill: 83,
  state: 'warning',
  allowance: 'free',
  stale: false,
  pools: null,
}

function tip(id: string, label: string | null): TipCardView {
  return {
    card: {
      id,
      type: 'tip',
      locale: 'en',
      title: `Title ${id}`,
      description: `Description ${id}`,
      action: null,
      published_at: '2026-10-25T10:00:00.000Z',
    },
    link: label
      ? { kind: 'internal', href: `/en/settings?${id}`, label }
      : null,
  }
}

function Harness({
  view = warning,
  initialCards = [
    tip('a', 'Open timing settings'),
    tip('b', 'Open quiet hours'),
  ],
  canDismiss = true,
  onSeen = vi.fn(),
  onDismiss = vi.fn(),
  onChoosePlan = vi.fn(),
  extraMeter,
  extraCarriesOn,
}: {
  view?: MessageUsageView
  initialCards?: TipCardView[]
  canDismiss?: boolean
  onSeen?: (id: string) => void
  onDismiss?: (id: string) => void
  onChoosePlan?: () => void
  extraMeter?: React.ReactNode
  extraCarriesOn?: boolean
}) {
  const panels = useHeaderPanels('metrics')
  const [cards, setCards] = useState(initialCards)
  return (
    <div data-header-actions="">
      <HeaderTools
        panels={panels}
        usage={{ view, isRefreshing: false, retry: vi.fn() }}
        tips={{
          cards,
          canDismiss,
          onSeen: (id) => {
            onSeen(id)
            setCards((current) =>
              current.map((view) =>
                view.card.id === id
                  ? {
                      ...view,
                      card: {
                        ...view.card,
                        first_viewed_at: new Date().toISOString(),
                      },
                    }
                  : view
              )
            )
          },
          onAction: vi.fn(),
          onDismiss: (id) => {
            onDismiss(id)
            setCards((current) => current.filter((c) => c.card.id !== id))
          },
        }}
        onChoosePlan={onChoosePlan}
        extraMeter={extraMeter}
        extraCarriesOn={extraCarriesOn}
      />
      <button type="button">Outside</button>
    </div>
  )
}

const usageTrigger = () => screen.getByRole('button', { name: /^Usage/ })
const tipsTrigger = () => screen.getByRole('button', { name: 'Tips & updates' })

describe('HeaderTools', () => {
  let observed: Element[] = []
  let panelsLoaded = false
  beforeEach(async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    observed = []
    // Every observed entry counts as fully on screen.
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          private callback: (
            entries: Partial<IntersectionObserverEntry>[]
          ) => void
        ) {}
        observe(element: Element) {
          observed.push(element)
          this.callback([
            { isIntersecting: true, intersectionRatio: 1, target: element },
          ])
        }
        disconnect() {}
      }
    )
    // The panels load the first time one opens; once loaded they open at
    // once, so the tests below can read them synchronously.
    if (!panelsLoaded) {
      renderEmbedded(<Harness />, 'en')
      fireEvent.click(tipsTrigger())
      await screen.findByText('Title a', {}, { timeout: 10_000 })
      fireEvent.click(usageTrigger())
      await screen.findByText('Free messages', {}, { timeout: 10_000 })
      cleanup()
      observed = []
      panelsLoaded = true
    }
  }, 30_000)
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('shows what is left in a pill beside "Usage", with a dialog trigger', () => {
    renderEmbedded(<Harness />, 'en')
    const trigger = usageTrigger()
    expect(trigger.textContent).toBe('Usage5')
    expect(trigger.getAttribute('aria-label')).toBe('Usage: 5 messages left')
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('opens the usage panel with the explicit count and one plan action', () => {
    const onChoosePlan = vi.fn()
    renderEmbedded(<Harness onChoosePlan={onChoosePlan} />, 'en')
    fireEvent.click(usageTrigger())

    const dialog = screen.getByRole('dialog', { name: 'Message usage' })
    expect(usageTrigger().getAttribute('aria-controls')).toBe(dialog.id)
    expect(document.activeElement).toBe(dialog)
    expect(within(dialog).getByText('Free messages')).toBeTruthy()
    expect(within(dialog).getByText('25 / 30 used')).toBeTruthy()
    expect(within(dialog).getByText('5 messages remaining')).toBeTruthy()
    expect(
      within(dialog).getByRole('progressbar').getAttribute('aria-valuenow')
    ).toBe('25')

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Choose a plan' })
    )
    expect(onChoosePlan).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows unlimited own-number usage without revealing its internal allowance', () => {
    renderEmbedded(
      <Harness
        view={{
          ...warning,
          allowance: 'monthly',
          ownNumberUnlimited: true,
          pools: {
            akeed: { used: 25, limit: 1000, remaining: 975 },
            ownNumber: { used: 18, limit: 30000, remaining: 29982 },
          },
        }}
      />,
      'en'
    )
    // Unlimited: no count pill.
    expect(usageTrigger().textContent).toBe('Usage')
    fireEvent.click(usageTrigger())
    const dialog = screen.getByRole('dialog', { name: 'Message usage' })
    expect(within(dialog).getByText('18 used · Unlimited')).toBeTruthy()
    expect(within(dialog).getAllByRole('progressbar')).toHaveLength(1)
    expect(dialog.textContent).not.toContain('30,000')
    expect(dialog.textContent).not.toContain('29,982')
  })

  it('shows only the two meters while extra messages carry on past the plan', () => {
    renderEmbedded(
      <Harness
        view={{
          ...warning,
          used: 30,
          remaining: 0,
          fill: 100,
          state: 'exhausted',
        }}
        extraMeter={<p>Extra messages meter</p>}
      />,
      'en'
    )
    fireEvent.click(usageTrigger())

    const dialog = screen.getByRole('dialog', { name: 'Message usage' })
    expect(within(dialog).getByText('30 / 30 used')).toBeTruthy()
    expect(within(dialog).getByText('Extra messages meter')).toBeTruthy()
    expect(within(dialog).queryByText(/messages remaining/)).toBeNull()
    expect(
      within(dialog).queryByRole('button', { name: 'Choose a plan' })
    ).toBeNull()
  })

  it('keeps the indicator calm while extra messages carry on, red once they pause', () => {
    const exhausted: MessageUsageView = {
      ...warning,
      used: 30,
      remaining: 0,
      fill: 100,
      state: 'exhausted',
    }
    const critical = 'var(--p-color-bg-surface-critical)'
    const { unmount } = renderEmbedded(
      <Harness view={exhausted} extraCarriesOn />,
      'en'
    )
    expect(usageTrigger().style.background).not.toBe(critical)
    unmount()

    renderEmbedded(<Harness view={exhausted} />, 'en')
    expect(usageTrigger().style.background).toBe(critical)
    expect(usageTrigger().textContent).toBe('Usage0')
  })

  it('shows only the counts below the warning threshold', () => {
    renderEmbedded(
      <Harness
        view={{ ...warning, used: 8, remaining: 22, fill: 26, state: 'ok' }}
      />,
      'en'
    )
    fireEvent.click(usageTrigger())

    const dialog = screen.getByRole('dialog', { name: 'Message usage' })
    expect(within(dialog).getByText('8 / 30 used')).toBeTruthy()
    expect(within(dialog).getByText('22 messages remaining')).toBeTruthy()
    expect(
      within(dialog).queryByText('Confirmations stop when these run out.')
    ).toBeNull()
    expect(
      within(dialog).queryByRole('button', { name: 'Choose a plan' })
    ).toBeNull()
  })

  it('keeps one panel open at a time and toggles on its trigger', () => {
    renderEmbedded(<Harness />, 'en')
    fireEvent.click(usageTrigger())
    fireEvent.click(tipsTrigger())
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: 'Tips & updates' })).toBeTruthy()

    fireEvent.click(tipsTrigger())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    renderEmbedded(<Harness />, 'en')
    fireEvent.click(usageTrigger())
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(usageTrigger()))
  })

  it('closes tips from the header without dismissing any entry', () => {
    const onDismiss = vi.fn()
    renderEmbedded(<Harness onDismiss={onDismiss} />, 'en')
    fireEvent.click(tipsTrigger())
    const dialog = screen.getByRole('dialog', { name: 'Tips & updates' })
    expect(
      within(dialog).getAllByRole('button', { name: 'Close' })
    ).toHaveLength(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
    fireEvent.click(tipsTrigger())
    expect(screen.getByText('Title a')).toBeTruthy()
    expect(screen.getByText('Title b')).toBeTruthy()
  })

  it('closes on an outside press without dismissing anything', () => {
    const onDismiss = vi.fn()
    renderEmbedded(<Harness onDismiss={onDismiss} />, 'en')
    fireEvent.click(tipsTrigger())
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('closes when Tab leaves the panel, without taking focus back', () => {
    renderEmbedded(<Harness />, 'en')
    fireEvent.click(usageTrigger())
    const outside = screen.getByRole('button', { name: 'Outside' })
    fireEvent.blur(screen.getByRole('dialog'), { relatedTarget: outside })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('records tip views after two seconds in their order', () => {
    vi.useFakeTimers()
    const onSeen = vi.fn()
    renderEmbedded(<Harness onSeen={onSeen} />, 'en')
    expect(onSeen).not.toHaveBeenCalled()

    fireEvent.click(tipsTrigger())
    const dialog = screen.getByRole('dialog', { name: 'Tips & updates' })
    expect(onSeen).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(2000))
    expect(onSeen.mock.calls.map(([id]) => id)).toEqual(['a', 'b'])
    const titles = within(dialog).getAllByRole('heading', { level: 3 })
    expect(titles.map((h) => h.textContent)).toEqual(['Title a', 'Title b'])
  })

  it('highlights the trigger with a count while tips are unread, then keeps the read cards', () => {
    vi.useFakeTimers()
    const unread = tip('new', 'Open settings')
    unread.card.first_viewed_at = null
    const read = tip('old', null)
    read.card.first_viewed_at = '2026-10-26T10:00:00.000Z'
    renderEmbedded(<Harness initialCards={[unread, read]} />, 'en')
    const trigger = screen.getByRole('button', {
      name: 'Tips & updates — 1 unread item',
    })
    expect(trigger.getAttribute('style')).toContain(
      '--p-color-bg-surface-magic'
    )
    expect(
      trigger.querySelector('[aria-hidden="true"]')?.getAttribute('style')
    ).toContain('--p-color-icon-magic')
    expect(within(trigger).getByText('1')).toBeTruthy()
    expect(usageTrigger().getAttribute('style')).toContain(
      '--p-color-bg-surface-warning'
    )
    fireEvent.click(trigger)
    const dot = screen
      .getByRole('heading', { name: /Title new/ })
      .parentElement?.querySelector<HTMLElement>('[aria-hidden="true"]')
    expect(dot?.style.visibility).toBe('visible')
    expect(
      screen.getByRole('heading', { name: /Unread.*Title new/ })
    ).toBeTruthy()
    act(() => vi.advanceTimersByTime(1999))
    expect(
      screen.getByRole('heading', { name: /Unread.*Title new/ })
    ).toBeTruthy()
    act(() => vi.advanceTimersByTime(1))
    expect(dot?.style.visibility).toBe('hidden')
    expect(screen.getByRole('heading', { name: 'Title new' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Title old' })).toBeTruthy()
    expect(tipsTrigger().getAttribute('aria-label')).toBeNull()
    expect(tipsTrigger().getAttribute('style')).not.toContain(
      '--p-color-bg-surface-magic'
    )
    expect(
      tipsTrigger().querySelector('[aria-hidden="true"]')?.getAttribute('style')
    ).not.toContain('--p-color-icon-magic')
    expect(within(tipsTrigger()).queryByText('1')).toBeNull()
  })

  it('counts only the unread tips on the trigger', () => {
    const first = tip('one', null)
    first.card.first_viewed_at = null
    const second = tip('two', null)
    second.card.first_viewed_at = null
    const read = tip('three', null)
    read.card.first_viewed_at = '2026-10-26T10:00:00.000Z'
    renderEmbedded(<Harness initialCards={[first, second, read]} />, 'en')
    const trigger = screen.getByRole('button', {
      name: 'Tips & updates — 2 unread items',
    })
    expect(within(trigger).getByText('2')).toBeTruthy()
  })

  it('moves focus to the next entry after a dismissal, then to the empty state', async () => {
    renderEmbedded(<Harness />, 'en')
    fireEvent.click(tipsTrigger())
    fireEvent.click(
      screen.getByRole('button', { name: 'Dismiss “Title a” for good' })
    )
    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe('Open quiet hours')
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Dismiss “Title b” for good' })
    )
    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe(
        'No tips or updates right now'
      )
    )
    expect(screen.getByRole('dialog', { name: 'Tips & updates' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('button', { name: 'Tips & updates' })).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(usageTrigger()))
  })

  it('hides dismissal when the account may not dismiss', () => {
    renderEmbedded(<Harness canDismiss={false} />, 'en')
    fireEvent.click(tipsTrigger())
    expect(screen.queryByRole('button', { name: /Dismiss/ })).toBeNull()
  })

  it('omits the tips trigger when there is nothing to show', () => {
    renderEmbedded(<Harness initialCards={[]} />, 'en')
    expect(screen.queryByRole('button', { name: 'Tips & updates' })).toBeNull()
  })

  it('stays neutral while loading and when usage is unknown', () => {
    renderEmbedded(<Harness view={{ kind: 'loading' }} />, 'en')
    expect(usageTrigger().textContent).toBe('Usage')
    expect(usageTrigger().getAttribute('aria-busy')).toBe('true')
  })

  it('keeps the last count after a failed refresh and offers a retry', () => {
    renderEmbedded(<Harness view={{ ...warning, stale: true }} />, 'en')
    expect(usageTrigger().getAttribute('aria-label')).toBe(
      'Usage: 5 messages left'
    )
    fireEvent.click(usageTrigger())
    expect(screen.getByText('Unable to refresh usage')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Retry loading message usage' })
    ).toBeTruthy()
  })

  it('reads in Arabic', () => {
    renderEmbedded(<Harness />, 'ar')
    expect(
      screen.getByRole('button', { name: 'الباقة: 5 رسائل متبقية' })
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'نصائح وتحديثات' })).toBeTruthy()
  })
})
