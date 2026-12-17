import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import type { NeedsActionItem } from '@/features/dashboard/model/dashboard.model'
import { NeedsActionCard } from './overview/NeedsActionCard'
import { renderEmbedded } from './embeddedTestUtils'

const auth = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn() },
  fetchWithAuth: vi.fn(),
}))
vi.mock('@/shared/lib/auth', () => auth)

const held = {
  verification_id: 'held-1',
  order_id: 'order-1042',
  external_order_id: null,
  platform: null,
  order_number: '1042',
  customer_name: 'Mona Adel',
  customer_phone: '+201001234567',
  total_price: '850',
  currency: 'EGP',
  created_at: '2026-12-17T14:05:00Z',
  updated_at: '2026-12-17T14:05:00Z',
  reason: {
    type: 'possible_duplicate',
    since: null,
    hours: null,
    failure_code: null,
  },
  capabilities: [{ action: 'send_held_duplicate', supported: true }],
  duplicate_of: {
    order_id: 'order-1041',
    order_number: '1041',
    created_at: '2026-12-17T11:50:00Z',
    status: 'confirmed',
    verification_id: 'earlier-1',
  },
} as NeedsActionItem

describe('a possible duplicate in the Shopify dashboard', () => {
  it('opens the earlier order and sends the confirmation', async () => {
    auth.api.post.mockResolvedValue({ success: true, status: 'sent' })
    const onOpenDetails = vi.fn()
    renderEmbedded(
      <NeedsActionCard
        needsAction={{ count: 1, items: [held] }}
        timeZone="UTC"
        canConfirm
        onOpenDetails={onOpenDetails}
        onRequestConfirm={vi.fn()}
        onViewAll={vi.fn()}
        onHandle={vi.fn()}
      />,
      'en'
    )
    expect(screen.getAllByText('Possible duplicate').length).toBeGreaterThan(0)
    // A phone card: the earlier order is in the card's sheet.
    fireEvent.click(screen.getByRole('button', { name: /#1042/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'View #1041' }))
    expect(onOpenDetails).toHaveBeenCalledWith('earlier-1')

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Send confirmation' })[0]
    )
    await waitFor(() =>
      expect(auth.api.post).toHaveBeenCalledWith(
        '/api/verifications/held-1/hold/release'
      )
    )
  })
})
