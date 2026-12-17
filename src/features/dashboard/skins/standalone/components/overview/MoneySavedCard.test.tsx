import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@/shared/lib/http'
import type { MoneySaved } from '@/features/dashboard/model/dashboard.model'
import { renderStandalone } from '../shared/standaloneTestUtils'
import { renderEmbedded } from '../../../embedded/components/embeddedTestUtils'
import { MoneySavedCard } from './MoneySavedCard'
import { MoneySavedCard as EmbeddedMoneySavedCard } from '../../../embedded/components/overview/MoneySavedCard'

const auth = vi.hoisted(() => ({ api: { put: vi.fn() } }))
vi.mock('@/shared/lib/auth', () => auth)

const notice = vi.hoisted(() => ({ success: vi.fn() }))
vi.mock('@/shared/ui', async (load) => ({
  ...(await load<typeof import('@/shared/ui')>()),
  notify: notice,
}))

const estimate: MoneySaved = {
  orders: 60,
  cost: { amount: 80, currency: 'EGP', source: 'default' },
  amount: 4800,
  currency: 'EGP',
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.api.put.mockResolvedValue({
    cost: { amount: 95, currency: 'EGP', source: 'merchant' },
  })
})

describe('MoneySavedCard (standalone)', () => {
  it('shows the amount, the cost per order and that it is an estimate', () => {
    renderStandalone(<MoneySavedCard savings={estimate} canEdit />, 'en')

    expect(screen.getByRole('heading', { name: 'Money saved' })).toBeTruthy()
    expect(screen.getByText('4,800.00 EGP')).toBeTruthy()
    expect(
      screen.getByText(
        (_, node) =>
          node?.textContent === '60 orders × 80.00 EGP' &&
          node.tagName === 'SPAN'
      )
    ).toBeTruthy()
    expect(screen.getByText('Estimate')).toBeTruthy()
  })

  it('saves a new cost in the store currency', async () => {
    renderStandalone(<MoneySavedCard savings={estimate} canEdit />, 'en')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Change the cost of one refused order',
      })
    )
    const field = screen.getByLabelText('Cost of one refused order')
    expect((field as HTMLInputElement).value).toBe('80')
    fireEvent.change(field, { target: { value: '95' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(notice.success).toHaveBeenCalledWith({ message: 'Cost saved' })
    )
    expect(auth.api.put).toHaveBeenCalledWith(
      '/api/savings/refused-order-cost',
      { amount: 95, currency: 'EGP' }
    )
    expect(screen.queryByLabelText('Cost of one refused order')).toBeNull()
  })

  it('refuses an unusable amount without calling the server', () => {
    renderStandalone(<MoneySavedCard savings={estimate} canEdit />, 'en')

    fireEvent.click(screen.getByRole('button', { name: /Change the cost/ }))
    fireEvent.change(screen.getByLabelText('Cost of one refused order'), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert').textContent).toBe(
      'Enter an amount above 0'
    )
    expect(auth.api.put).not.toHaveBeenCalled()
  })

  it('says when the user may not change it', async () => {
    auth.api.put.mockRejectedValue(
      new ApiError('Forbidden', 403, 'ORGANIZATION_ROLE_REQUIRED')
    )
    renderStandalone(<MoneySavedCard savings={estimate} canEdit />, 'en')

    fireEvent.click(screen.getByRole('button', { name: /Change the cost/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Only the store owner or an admin can do this.'
    )
  })

  it('offers no change to a viewer', () => {
    renderStandalone(
      <MoneySavedCard savings={estimate} canEdit={false} />,
      'en'
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('4,800.00 EGP')).toBeTruthy()
  })

  it('asks for the cost when the currency has no default', () => {
    renderStandalone(
      <MoneySavedCard
        savings={{ orders: 7, cost: null, amount: null, currency: 'USD' }}
        canEdit
      />,
      'en'
    )

    expect(screen.getByText('7 orders')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add your cost' }))
    expect(screen.getByText('USD')).toBeTruthy()
  })

  it('reads in Arabic', () => {
    renderStandalone(<MoneySavedCard savings={estimate} canEdit />, 'ar')

    expect(
      screen.getByRole('heading', { name: 'المبلغ الذي وفّرته' })
    ).toBeTruthy()
    expect(screen.getByText('تقديري')).toBeTruthy()
    // The amount is a left-to-right island, so the symbol and number keep their gap.
    for (const amount of screen.getAllByText(/ج\.م/))
      expect(amount.closest('bdi')?.getAttribute('dir')).toBe('ltr')
    expect(screen.getByRole('button', { name: /تغيير تكلفة/ })).toBeTruthy()
  })
})

describe('MoneySavedCard (embedded)', () => {
  it('opens the cost field inside the card and saves', async () => {
    renderEmbedded(<EmbeddedMoneySavedCard savings={estimate} canEdit />, 'en')

    expect(screen.getByText('4,800.00 EGP')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Change the cost/ }))
    fireEvent.change(screen.getByLabelText('Cost of one refused order'), {
      target: { value: '95' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(auth.api.put).toHaveBeenCalledWith(
        '/api/savings/refused-order-cost',
        { amount: 95, currency: 'EGP' }
      )
    )
  })
})
