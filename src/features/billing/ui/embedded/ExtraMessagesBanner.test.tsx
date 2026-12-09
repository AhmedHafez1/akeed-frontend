import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { renderEmbedded } from '@/features/dashboard/skins/embedded/components/embeddedTestUtils'
import type {
  ExtraMessagesBannerKind,
  ExtraMessagesView,
} from '@/features/billing/domain/extraMessages'
import { extraMessagesView } from '@/features/billing/testing/extraMessagesFixture'
import { ExtraMessagesBanner } from './ExtraMessagesBanner'

const ISOLATES = new RegExp(
  `[${String.fromCharCode(0x2066)}${String.fromCharCode(0x2069)}]`,
  'g'
)
const plainText = () => (document.body.textContent ?? '').replace(ISOLATES, '')

function renderBanner(
  kind: ExtraMessagesBannerKind,
  view: ExtraMessagesView,
  canEdit = true
) {
  const handlers = {
    onSwitchOn: vi.fn().mockResolvedValue(undefined),
    onDismiss: vi.fn(),
    onChangeLimit: vi.fn(),
    onUpgrade: vi.fn(),
  }
  renderEmbedded(
    <ExtraMessagesBanner
      kind={kind}
      view={view}
      isSaving={false}
      canEdit={canEdit}
      {...handlers}
    />,
    'en'
  )
  return handlers
}

const ON = {
  enabled: true,
  capMicros: 25_000_000,
  consentedRateMicros: 25_000,
}

describe('ExtraMessagesBanner', () => {
  it('offers extra messages and can be put off for the period', () => {
    const { onDismiss } = renderBanner('offer', extraMessagesView())
    expect(
      screen.getByText('Keep confirming when your messages run out')
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('shows staff no offer they cannot act on', () => {
    renderBanner('offer', extraMessagesView(), false)
    expect(
      screen.queryByText('Keep confirming when your messages run out')
    ).toBeNull()
  })

  it('names the waiting orders when confirmations pause', () => {
    const { onUpgrade } = renderBanner(
      'off',
      extraMessagesView({ heldOrders: 12 })
    )
    expect(plainText()).toContain(
      'Confirmations are paused. 12 orders are waiting. Switch on extra messages or upgrade your plan.'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }))
    expect(onUpgrade).toHaveBeenCalled()
    fireEvent.click(
      screen.getByRole('button', { name: 'Switch on extra messages' })
    )
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('leaves the waiting count out when nothing is waiting', () => {
    renderBanner('off', extraMessagesView())
    expect(plainText()).toContain(
      'Confirmations are paused. Switch on extra messages or upgrade your plan.'
    )
  })

  it('sends the merchant to raise the limit near it', () => {
    const { onChangeLimit } = renderBanner(
      'near',
      extraMessagesView(ON, { count: 900, micros: 22_500_000 })
    )
    expect(plainText()).toContain("You've spent $22.50 of your $25 limit")
    fireEvent.click(screen.getByRole('button', { name: 'Change limit' }))
    expect(onChangeLimit).toHaveBeenCalled()
  })

  it('offers no upgrade on Scale at the limit', () => {
    renderBanner(
      'cap',
      extraMessagesView(
        { ...ON, planId: 'business', heldOrders: 1 },
        { count: 1000, micros: 25_000_000 }
      )
    )
    expect(plainText()).toContain(
      '1 order is waiting. Raise your limit or wait until December 31, 2026.'
    )
    expect(screen.queryByRole('button', { name: 'Upgrade plan' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Raise limit' })).toBeTruthy()
  })

  it('accepts a raised rate with the same limit', () => {
    const { onSwitchOn } = renderBanner(
      'rate',
      extraMessagesView({
        ...ON,
        consentedRateMicros: 20_000,
        needsConsent: true,
      })
    )
    fireEvent.click(screen.getByRole('button', { name: /^Accept/ }))
    expect(onSwitchOn).toHaveBeenCalledWith(25_000_000)
  })
})
