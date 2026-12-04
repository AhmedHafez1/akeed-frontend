import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import type { CapacitySummary } from '@/features/dashboard/model/dashboard.model'
import { renderStandalone } from '../shared/standaloneTestUtils'
import { renderEmbedded } from '../../../embedded/components/embeddedTestUtils'
import { BlockedOrdersBanner } from './BlockedOrdersBanner'
import { BlockedOrdersBanner as EmbeddedBlockedOrdersBanner } from '../../../embedded/components/overview/BlockedOrdersBanner'
import { resolveRowStatus } from '@/features/dashboard/domain/confirmationRowStatus'
import { resolveRowDescriptionKey } from '@/features/dashboard/domain/verificationRow'
import type { VerificationItem } from '@/features/dashboard/model/dashboard.model'

const billingApi = vi.hoisted(() => ({
  fetchShopifyPlans: vi.fn(),
  createShopifySubscription: vi.fn(),
}))

vi.mock('@/features/billing/api/shopifyPlansApi', () => billingApi)

beforeEach(() => {
  vi.clearAllMocks()
  billingApi.createShopifySubscription.mockResolvedValue({
    confirmationUrl: '#approved',
  })
})

const credits: CapacitySummary = {
  blocked_count: 3,
  mode: 'credits',
  remaining: 0,
  action: 'recharge',
  reset_at: null,
}

const plan: CapacitySummary = {
  blocked_count: 12,
  mode: 'plan',
  remaining: 0,
  action: 'upgrade',
  reset_at: '2026-11-01T00:00:00.000Z',
}

describe('BlockedOrdersBanner (standalone)', () => {
  it.each([
    ['sending', 'Sending held orders (3 left)'],
    ['waiting', 'Orders waiting to be sent (3)'],
  ] as const)(
    'shows %s without a purchase link',
    (held_orders_state, title) => {
      renderStandalone(
        <BlockedOrdersBanner
          capacity={{ ...credits, held_orders_state, remaining: 1 }}
          timeZone="UTC"
        />,
        'en'
      )
      expect(screen.getByRole('status').textContent).toBe(title)
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.queryByRole('link')).toBeNull()
      expect(screen.queryByRole('button')).toBeNull()
    }
  )

  it('describes a positive balance that cannot pay for the next send', () => {
    renderStandalone(
      <BlockedOrdersBanner
        capacity={{
          ...credits,
          held_orders_state: 'out_of_capacity',
          remaining: 1,
        }}
        timeZone="UTC"
      />,
      'en'
    )
    expect(screen.getByRole('alert').textContent).toContain(
      'Your balance is too low to send the next confirmation.'
    )
    expect(screen.getByRole('link', { name: 'Top up balance' })).toBeTruthy()
  })

  it('shows nothing while no order is blocked', () => {
    const { container } = renderStandalone(
      <BlockedOrdersBanner
        capacity={{ ...credits, blocked_count: 0 }}
        timeZone="UTC"
      />
    )
    expect(container.textContent).toBe('')
    renderStandalone(<BlockedOrdersBanner capacity={null} timeZone="UTC" />)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('counts the waiting orders and links to topping up', () => {
    renderStandalone(
      <BlockedOrdersBanner capacity={credits} timeZone="UTC" />,
      'en'
    )

    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('Orders waiting to be sent: 3')
    expect(alert.textContent).toContain('Balance left: EGP 0')
    expect(alert.textContent).toContain('Top up and Akeed sends them')
    expect(
      screen.getByRole('link', { name: 'Top up balance' }).getAttribute('href')
    ).toBe('/en/billing')
  })

  it('speaks Arabic by default', () => {
    renderStandalone(<BlockedOrdersBanner capacity={credits} timeZone="UTC" />)

    expect(screen.getByRole('alert').textContent).toContain(
      'طلبات بانتظار الإرسال: 3'
    )
    expect(
      screen.getByRole('link', { name: 'اشحن الرصيد' }).getAttribute('href')
    ).toBe('/ar/billing')
  })
})

describe('BlockedOrdersBanner (embedded)', () => {
  it.each([
    ['sending', 'Sending held orders (12 left)'],
    ['waiting', 'Orders waiting to be sent (12)'],
  ] as const)(
    'shows %s with neither Upgrade nor Renew',
    (held_orders_state, title) => {
      renderEmbedded(
        <EmbeddedBlockedOrdersBanner
          capacity={{
            ...plan,
            held_orders_state,
            renew_plan_id: 'basic',
            remaining: 10,
          }}
          timeZone="UTC"
          hostParam="host-1"
          onChoosePlan={vi.fn()}
        />,
        'en'
      )
      expect(screen.getByText(title).closest('[role="status"]')).toBeTruthy()
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.queryByRole('button')).toBeNull()
      expect(billingApi.createShopifySubscription).not.toHaveBeenCalled()
    }
  )

  it('offers an upgrade with the reset date beside it', () => {
    const onChoosePlan = vi.fn()
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={plan}
        timeZone="UTC"
        hostParam="host-1"
        onChoosePlan={onChoosePlan}
      />,
      'en'
    )

    expect(screen.getByText('Orders waiting to be sent: 12')).toBeTruthy()
    expect(screen.getByText(/renews on Nov 1, 2026/)).toBeTruthy()
    expect(screen.getByText(/Confirmations left this period: 0/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }))
    expect(onChoosePlan).toHaveBeenCalledTimes(1)
  })

  it('has no button on the top plan, only the reset date', () => {
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={{ ...plan, action: 'wait_reset' }}
        timeZone="UTC"
        hostParam="host-1"
        onChoosePlan={vi.fn()}
      />,
      'en'
    )

    expect(
      screen.getByText(/go out automatically when your allowance renews on/)
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Upgrade plan' })).toBeNull()
  })

  it('offers renewing the current paid plan beside the upgrade', async () => {
    const onChoosePlan = vi.fn()
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={{ ...plan, renew_plan_id: 'basic' }}
        timeZone="UTC"
        hostParam="host-1"
        onChoosePlan={onChoosePlan}
      />,
      'en'
    )

    expect(screen.getByText(/Upgrade or renew your plan/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }))
    expect(onChoosePlan).toHaveBeenCalledTimes(1)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Renew Basic now' }))
    })
    expect(billingApi.createShopifySubscription).toHaveBeenCalledWith(
      'basic',
      'host-1',
      { renew: true }
    )
  })

  it('sends one renewal however often the button is clicked', async () => {
    billingApi.createShopifySubscription.mockReturnValueOnce(
      new Promise(() => {})
    )
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={{ ...plan, renew_plan_id: 'basic' }}
        timeZone="UTC"
        hostParam="host-1"
        onChoosePlan={vi.fn()}
      />,
      'en'
    )

    const renew = screen.getByRole('button', { name: 'Renew Basic now' })
    await act(async () => {
      fireEvent.click(renew)
      fireEvent.click(renew)
      fireEvent.click(renew)
    })

    expect(billingApi.createShopifySubscription).toHaveBeenCalledTimes(1)
    expect(
      screen.getByText("You'll go to Shopify to approve the charge.")
    ).toBeTruthy()
  })

  it('offers only renewing on the top plan', () => {
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={{ ...plan, action: 'wait_reset', renew_plan_id: 'business' }}
        timeZone="UTC"
        hostParam="host-1"
        onChoosePlan={vi.fn()}
      />,
      'en'
    )

    expect(screen.getByText(/Renew your plan to send them now/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Renew Scale now' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Upgrade plan' })).toBeNull()
  })

  it.each(['upgrade', 'wait_reset'] as const)(
    'shows the reset date without early renewal during hosted checkout (%s)',
    (action) => {
      renderEmbedded(
        <EmbeddedBlockedOrdersBanner
          capacity={{ ...plan, action, renew_plan_id: 'business' }}
          timeZone="UTC"
          hostParam="host-1"
          onChoosePlan={vi.fn()}
          allowEarlyRenew={false}
        />,
        'en'
      )

      expect(
        screen.getByText(/go out automatically when your allowance renews on/)
      ).toBeTruthy()
      expect(screen.queryByRole('button', { name: /Renew .* now/ })).toBeNull()
      expect(
        Boolean(screen.queryByRole('button', { name: 'Upgrade plan' }))
      ).toBe(action === 'upgrade')
    }
  )

  it('says why a renewal could not start', async () => {
    billingApi.createShopifySubscription.mockRejectedValueOnce(
      new Error('down')
    )
    renderEmbedded(
      <EmbeddedBlockedOrdersBanner
        capacity={{ ...plan, renew_plan_id: 'pro' }}
        timeZone="UTC"
        hostParam={null}
        onChoosePlan={vi.fn()}
      />,
      'en'
    )

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Renew Pro now' }))
    })
    expect(billingApi.createShopifySubscription).toHaveBeenCalledWith(
      'pro',
      undefined,
      { renew: true }
    )
    expect(
      screen.getByText(
        'We could not start billing activation. Please try again.'
      )
    ).toBeTruthy()
  })
})

describe('blocked rows', () => {
  const row = {
    status: 'blocked',
    reason: 'INSUFFICIENT_CREDITS',
  } as VerificationItem

  it('read as waiting, not failed, and say they send themselves', () => {
    expect(resolveRowStatus(row)).toEqual({
      badge: 'blocked',
      tone: 'warning',
      kind: 'needsAction',
      sub: 'sub.waitingForCapacity',
    })
    expect(resolveRowDescriptionKey(row)).toBe('descriptions.blocked')
  })

  it('explain an order that waited too long', () => {
    expect(
      resolveRowDescriptionKey({
        status: 'failed',
        reason: 'capacity_block_stale',
      } as VerificationItem)
    ).toBe('reasons.capacity_block_stale')
  })
})
