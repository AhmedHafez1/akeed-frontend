import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DepositDetail } from '@/features/deposits'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'

const fetchDeposit = vi.fn()
const fetchReceiptLink = vi.fn()
const decideDeposit = vi.fn()

vi.mock('@/features/deposits/api/depositApi', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/deposits/api/depositApi')
  >()),
  fetchDeposit: (...args: unknown[]) => fetchDeposit(...args),
  fetchReceiptLink: (...args: unknown[]) => fetchReceiptLink(...args),
  decideDeposit: (...args: unknown[]) => decideDeposit(...args),
}))

const { renderEmbedded } = await import('../embeddedTestUtils')
const { ConfirmationDetailsModal } = await import('./ConfirmationDetailsModal')

function detail(overrides: Partial<DepositDetail> = {}): DepositDetail {
  return {
    id: 'deposit-1',
    state: 'receipt_received',
    revision: 3,
    requestFailure: null,
    requestedAmountMinor: 15000,
    receivedAmountMinor: null,
    currency: 'EGP',
    codToCollectMinor: null,
    orderTotalMinor: 100000,
    handoffState: null,
    syncState: null,
    hasReceipt: true,
    receiptState: 'saved',
    dueAt: '2026-12-04T10:00:00Z',
    overdueAt: null,
    replyOutcome: null,
    allowedActions: ['received', 'reject', 'waive'],
    receipt: {
      id: 'receipt-1',
      state: 'saved',
      contentType: 'image/jpeg',
      expiresAt: '2027-01-02T10:00:00Z',
      failureCode: null,
      receivedAt: '2026-12-03T11:00:00Z',
    },
    ...overrides,
  }
}

function renderDeposit(
  overrides: Partial<VerificationItem> = {},
  locale: 'ar' | 'en' = 'en'
) {
  const verification = {
    id: 'verification-1',
    order_id: 'order-1',
    order_number: '1150',
    customer_name: 'Synthetic Customer',
    customer_phone: '+201000000000',
    total_price: '1000.00',
    currency: 'EGP',
    status: 'awaiting_deposit',
    action_reason: 'deposit_receipt_review',
    reason: null,
    created_at: '2026-12-03T10:00:00Z',
    platform: 'shopify',
    deposit: detail(),
    ...overrides,
  } as unknown as VerificationItem
  return renderEmbedded(
    <ConfirmationDetailsModal
      verification={verification}
      timeZone="UTC"
      onClose={vi.fn()}
      canAct
    />,
    locale
  )
}

describe('ConfirmationDetailsModal with a deposit', () => {
  beforeEach(() => {
    fetchDeposit.mockReset()
    fetchReceiptLink.mockReset()
    decideDeposit.mockReset()
    fetchReceiptLink.mockResolvedValue({
      url: 'https://storage.example.test/receipt.jpg?token=synthetic',
      expiresIn: 60,
    })
  })

  it('shows the receipt beside the amounts and the decisions the server allows', async () => {
    fetchDeposit.mockResolvedValue(detail())
    renderDeposit()

    const image = await screen.findByAltText('The customer’s transfer receipt')
    expect(image.getAttribute('src')).toBe(
      'https://storage.example.test/receipt.jpg?token=synthetic'
    )
    expect(fetchReceiptLink).toHaveBeenCalledWith('verification-1', 'receipt-1')
    expect(screen.getAllByText('Receipt to review').length).toBeGreaterThan(0)
    expect(screen.getByText('Order total')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Deposit received' })
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Ask for a new receipt' })
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Skip deposit' })).toBeTruthy()
  })

  it('confirms before accepting, then sends the revision it showed', async () => {
    fetchDeposit.mockResolvedValue(detail())
    decideDeposit.mockResolvedValue(
      detail({
        state: 'received',
        revision: 4,
        receivedAmountMinor: 15000,
        codToCollectMinor: 85000,
        allowedActions: [],
      })
    )
    renderDeposit()

    fireEvent.click(
      await screen.findByRole('button', { name: 'Deposit received' })
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Accept deposit' })
    )

    await waitFor(() =>
      expect(decideDeposit).toHaveBeenCalledWith('verification-1', {
        action: 'received',
        expectedRevision: 3,
        idempotencyKey: expect.any(String),
      })
    )
  })

  it('asks the merchant to review again after a conflict', async () => {
    const { ApiError } = await import('@/shared/lib/http')
    fetchDeposit.mockResolvedValue(detail())
    decideDeposit.mockRejectedValue(
      new ApiError('changed', 409, 'DEPOSIT_STATE_CONFLICT')
    )
    renderDeposit()

    fireEvent.click(await screen.findByRole('button', { name: 'Skip deposit' }))
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Skip deposit' })).at(-1)!
    )

    expect(
      await screen.findByText(
        'This deposit changed while you were deciding. Review it, then choose again.'
      )
    ).toBeTruthy()
  })

  it('offers no decision to a viewer', async () => {
    fetchDeposit.mockResolvedValue(detail({ allowedActions: [] }))
    renderDeposit()

    await screen.findByAltText('The customer’s transfer receipt')
    expect(
      screen.queryByRole('button', { name: 'Deposit received' })
    ).toBeNull()
  })

  it('reads in Arabic', async () => {
    fetchDeposit.mockResolvedValue(detail())
    renderDeposit({}, 'ar')

    expect(
      await screen.findByRole('button', { name: 'تم استلام العربون' })
    ).toBeTruthy()
    expect(screen.getAllByText('إيصال للمراجعة').length).toBeGreaterThan(0)
  })

  it('shows the verified COD amount and deposit status after Shopify sync', async () => {
    fetchDeposit.mockResolvedValue(
      detail({
        state: 'received',
        orderTotalMinor: 102500,
        receivedAmountMinor: 8000,
        codToCollectMinor: 94500,
        handoffState: 'ready',
        syncState: 'synced',
        allowedActions: [],
      })
    )
    renderDeposit()

    const title = await screen.findByRole('heading', {
      name: /Deposit confirmed/,
    })
    expect(
      title.querySelector('.Polaris-Badge--toneSuccess')?.textContent
    ).toContain('Deposit confirmed')
    expect(screen.getByText(/945\.00/)).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Copy the COD amount' })
    ).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Review COD amount' })
    ).toBeNull()
  })

  it('keeps the deposit confirmed label and hides collection review when Shopify reports paid', async () => {
    fetchDeposit.mockResolvedValue(
      detail({
        state: 'received',
        orderTotalMinor: 102500,
        receivedAmountMinor: 8000,
        handoffState: 'reconciliation_required',
        syncState: 'synced',
        allowedActions: [],
      })
    )
    renderDeposit({ action_reason: 'deposit_reconciliation_required' }, 'ar')

    const status = await screen.findByText('تم تأكيد العربون')
    expect(status.closest('.Polaris-Badge--toneSuccess')).toBeTruthy()
    expect(screen.getByText(/تحقّق من دفعة العربون قبل الشحن/)).toBeTruthy()
    expect(screen.queryByText('مبلغ التحصيل')).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'راجع مبلغ التحصيل' })
    ).toBeNull()
  })
})
