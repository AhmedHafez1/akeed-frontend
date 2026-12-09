import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderEmbedded } from '@/features/dashboard/skins/embedded/components/embeddedTestUtils'
import type { ExtraMessagesView } from '@/features/billing/domain/extraMessages'
import { extraMessagesView } from '@/features/billing/testing/extraMessagesFixture'
import { ExtraMessagesCard } from './ExtraMessagesCard'

const ISOLATES = new RegExp(
  `[${String.fromCharCode(0x2066)}${String.fromCharCode(0x2069)}]`,
  'g'
)
const plainText = () => (document.body.textContent ?? '').replace(ISOLATES, '')

function renderCard(
  view: ExtraMessagesView | null,
  props: { canEdit?: boolean; isLoading?: boolean; isError?: boolean } = {}
) {
  const onSwitchOn = vi.fn().mockResolvedValue(undefined)
  const onSwitchOff = vi.fn().mockResolvedValue(undefined)
  const onRetry = vi.fn()
  renderEmbedded(
    <ExtraMessagesCard
      view={view}
      isLoading={props.isLoading ?? false}
      isError={props.isError ?? false}
      isSaving={false}
      canEdit={props.canEdit ?? true}
      onRetry={onRetry}
      onSwitchOn={onSwitchOn}
      onSwitchOff={onSwitchOff}
    />,
    'en'
  )
  return { onSwitchOn, onSwitchOff, onRetry }
}

const ON = {
  enabled: true,
  capMicros: 25_000_000,
  consentedRateMicros: 25_000,
}

describe('ExtraMessagesCard', () => {
  it('shows nothing for a store that is not offered extra messages', () => {
    renderCard(extraMessagesView({ offered: false, rateMicros: null }))
    expect(screen.queryByText('Extra messages')).toBeNull()
  })

  it('switches on with the plan default limit after the merchant agrees', async () => {
    const { onSwitchOn } = renderCard(
      extraMessagesView({ heldOrders: 3 }, { allowanceUsed: 1000 })
    )
    expect(screen.getByText('Off')).toBeTruthy()
    expect(plainText()).toContain('$0.025 per message, billed by Shopify')

    fireEvent.click(screen.getByRole('button', { name: 'Switch on' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent?.replace(ISOLATES, '')).toContain(
      '$0.025 per extra message'
    )
    expect(dialog.textContent).toContain('3 waiting orders will be sent now.')
    expect(
      (screen.getByLabelText('Monthly spending limit') as HTMLInputElement)
        .value
    ).toBe('25')

    const confirm = screen
      .getAllByRole('button', { name: 'Switch on' })
      .find((button) => dialog.contains(button))
    fireEvent.click(confirm!)
    await waitFor(() => expect(onSwitchOn).toHaveBeenCalledWith(25_000_000))
  })

  it('shows this period and keeps an invalid limit from saving', async () => {
    const { onSwitchOn } = renderCard(
      extraMessagesView(ON, { count: 900, micros: 22_500_000 })
    )
    expect(screen.getByText('On')).toBeTruthy()
    expect(plainText()).toContain('900 extra messages, $22.50 of $25')
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(
      '90'
    )

    fireEvent.click(screen.getByRole('button', { name: 'Change limit' }))
    const field = screen.getByLabelText('Monthly spending limit')
    fireEvent.change(field, { target: { value: '150' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }))
    expect(plainText()).toContain('Enter a limit of $100 or less.')
    expect(onSwitchOn).not.toHaveBeenCalled()

    fireEvent.change(field, { target: { value: '40' } })
    expect(plainText()).toContain('About 1,600 extra messages.')
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }))
    await waitFor(() => expect(onSwitchOn).toHaveBeenCalledWith(40_000_000))
  })

  it('switches off', async () => {
    const { onSwitchOff } = renderCard(extraMessagesView(ON))
    fireEvent.click(screen.getByRole('button', { name: 'Switch off' }))
    await waitFor(() => expect(onSwitchOff).toHaveBeenCalled())
  })

  it('pauses on a raised rate until the merchant accepts it, keeping the limit', async () => {
    const { onSwitchOn } = renderCard(
      extraMessagesView({
        ...ON,
        capMicros: 30_000_000,
        consentedRateMicros: 20_000,
        needsConsent: true,
      })
    )
    expect(screen.getByText('Paused')).toBeTruthy()
    expect(plainText()).toContain("Your new plan's rate is $0.025 per message")
    fireEvent.click(screen.getByRole('button', { name: /^Accept/ }))
    await waitFor(() => expect(onSwitchOn).toHaveBeenCalledWith(30_000_000))
  })

  it('says when extra messages start during a free trial', () => {
    renderCard(
      extraMessagesView({
        ...ON,
        inTrial: true,
        trialEndsAt: '2026-12-20T00:00:00.000Z',
      })
    )
    expect(plainText()).toContain(
      'Extra messages start after your free trial ends on December 20, 2026.'
    )
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('lets staff read the setting only', () => {
    renderCard(extraMessagesView(ON), { canEdit: false })
    expect(
      screen
        .getByRole('button', { name: 'Change limit' })
        .getAttribute('aria-disabled')
    ).toBe('true')
    expect(
      screen.getByText('Only the store owner or an admin can change this.')
    ).toBeTruthy()
  })

  it('offers a retry when the setting cannot be read', () => {
    const { onRetry } = renderCard(null, { isError: true })
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalled()
  })
})
