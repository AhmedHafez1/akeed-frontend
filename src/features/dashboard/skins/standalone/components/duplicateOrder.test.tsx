import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { ApiError } from '@/shared/lib/http'
import type {
  DashboardOverview,
  NeedsActionItem,
  VerificationItem,
} from '@/features/dashboard/model/dashboard.model'
import { releaseHeldErrorKey } from '@/features/dashboard/api/verificationMutations'
import { planConfirmationRowActions } from '@/features/dashboard/domain/confirmationRowActions'
import { resolveRowStatus } from '@/features/dashboard/domain/confirmationRowStatus'
import { duplicateHoursEarlier } from '@/features/dashboard/domain/duplicateOrder'
import { needsActionRowModel } from '@/features/dashboard/domain/needsActionRow'
import { NeedsActionCard } from './overview/NeedsActionCard'
import { renderStandalone } from './shared/standaloneTestUtils'

const auth = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn() },
  fetchWithAuth: vi.fn(),
}))
vi.mock('@/shared/lib/auth', () => auth)

function held(overrides: Partial<NeedsActionItem> = {}): NeedsActionItem {
  return {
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
    capabilities: [
      { action: 'merchant_no_reply_cancellation', supported: true },
      { action: 'merchant_manual_confirmation', supported: false },
      { action: 'send_held_duplicate', supported: true },
    ],
    duplicate_of: {
      order_id: 'order-1041',
      order_number: '1041',
      created_at: '2026-12-17T11:50:00Z',
      status: 'confirmed',
      verification_id: 'earlier-1',
    },
    ...overrides,
  } as NeedsActionItem
}

describe('a possible duplicate in Needs action', () => {
  it('offers send and cancel, no confirm and no chat', () => {
    const model = needsActionRowModel(held(), {
      fallbackPrefix: 'Order',
      canAct: true,
    })
    expect(model.status).toEqual({
      kind: 'needsAction',
      badge: 'possibleDuplicate',
    })
    expect(model.confirmable).toBe(false)
    expect(model.chatUrl).toBeNull()
    expect(model.cancelable).toBe(true)
    expect(model.duplicate).toMatchObject({
      earlierLabel: '#1041',
      canSend: true,
    })
  })

  it('leaves a viewer neither send nor cancel', () => {
    const model = needsActionRowModel(held(), {
      fallbackPrefix: 'Order',
      canAct: false,
    })
    expect(model.cancelable).toBe(false)
    expect(model.duplicate?.canSend).toBe(false)
  })

  it('counts whole hours between the two orders', () => {
    expect(
      duplicateHoursEarlier('2026-12-17T14:05:00Z', '2026-12-17T11:50:00Z')
    ).toBe(2)
    expect(
      duplicateHoursEarlier('2026-12-17T14:05:00Z', '2026-12-17T13:30:00Z')
    ).toBe(0)
    expect(duplicateHoursEarlier('2026-12-17T14:05:00Z', null)).toBeNull()
  })

  it('names the earlier order beside the badge and sends from the card', async () => {
    auth.api.post.mockResolvedValue({
      success: true,
      verificationId: 'held-1',
      status: 'sent',
    })
    renderStandalone(
      <NeedsActionCard
        needsAction={
          { count: 1, items: [held()] } as DashboardOverview['needs_action']
        }
        timeZone="UTC"
        canConfirm
        onRequestConfirm={vi.fn()}
        onRequestCancel={vi.fn()}
        viewAllHref="/en/verifications?tab=needs_action"
        handleHref={(id) => `/en/verifications?tab=change_requested&open=${id}`}
        detailsHref={(id) => `/en/verifications?open=${id}`}
      />,
      'en'
    )
    const table = within(screen.getByRole('table'))
    const badge = table.getByText('Possible duplicate')
    expect(badge.closest('[title]')?.getAttribute('title')).toBe(
      'Same phone and total as #1041, 2 hours earlier'
    )
    expect(
      table.getByRole('link', { name: '#1041' }).getAttribute('href')
    ).toBe('/en/verifications?open=earlier-1')

    fireEvent.click(screen.getByRole('button', { name: 'Send confirmation' }))
    await waitFor(() =>
      expect(auth.api.post).toHaveBeenCalledWith(
        '/api/verifications/held-1/hold/release'
      )
    )
  })

  it('reads in Arabic', () => {
    renderStandalone(
      <NeedsActionCard
        needsAction={
          { count: 1, items: [held()] } as DashboardOverview['needs_action']
        }
        timeZone="UTC"
        canConfirm
        onRequestConfirm={vi.fn()}
        onRequestCancel={vi.fn()}
        viewAllHref="/ar/verifications"
        handleHref={(id) => `/ar/verifications?open=${id}`}
      />
    )
    const table = within(screen.getByRole('table'))
    expect(
      table
        .getByText('طلب مكرر محتمل')
        .closest('[title]')
        ?.getAttribute('title')
    ).toBe('نفس الهاتف والإجمالي مثل #1041، قبل ساعتين')
    expect(screen.getByRole('button', { name: 'إرسال التأكيد' })).toBeTruthy()
  })
})

describe('a held order in the Confirmations list', () => {
  const row = (overrides: Partial<VerificationItem> = {}) =>
    ({
      id: 'held-1',
      status: 'on_hold',
      is_test: false,
      action_reason: 'possible_duplicate',
      capabilities: [
        { action: 'merchant_no_reply_cancellation', supported: true },
        { action: 'send_held_duplicate', supported: true },
        { action: 'auto_cancel_exclusion', supported: true },
      ],
      ...overrides,
    }) as VerificationItem

  it('offers send and cancel to an owner, no chat and no auto-cancel', () => {
    const plan = planConfirmationRowActions(row(), {
      canWrite: true,
      canRetry: true,
    })
    expect(plan.canSendHeld).toBe(true)
    expect(plan.canCancel).toBe(true)
    expect(plan.primary).toBeNull()
    expect(plan.autoCancelToggle).toBeNull()
  })

  it('offers a viewer nothing to do', () => {
    const plan = planConfirmationRowActions(row(), {
      canWrite: false,
      canRetry: false,
    })
    expect(plan.canSendHeld).toBe(false)
    expect(plan.canCancel).toBe(false)
  })

  it('reads as a possible duplicate, and a canceled one as a duplicate', () => {
    expect(resolveRowStatus(row())).toMatchObject({
      badge: 'possibleDuplicate',
      kind: 'needsAction',
      sub: 'sub.possibleDuplicate',
    })
    expect(
      resolveRowStatus(
        row({
          status: 'canceled',
          action_reason: null,
          cancellation_source: 'merchant_duplicate',
        })
      ).sub
    ).toBe('sub.canceledDuplicate')
  })
})

describe('releaseHeldErrorKey', () => {
  it('maps the server codes to their messages', () => {
    expect(
      releaseHeldErrorKey(new ApiError('x', 409, 'VERIFICATION_NOT_ON_HOLD'))
    ).toBe('notOnHold')
    expect(
      releaseHeldErrorKey(
        new ApiError('x', 503, 'VERIFICATION_HOLD_RELEASE_FAILED')
      )
    ).toBe('tryAgain')
    expect(
      releaseHeldErrorKey(new ApiError('x', 403, 'VERIFICATION_ROLE_REQUIRED'))
    ).toBe('readOnly')
    expect(releaseHeldErrorKey(new Error('offline'))).toBe('generic')
  })
})
