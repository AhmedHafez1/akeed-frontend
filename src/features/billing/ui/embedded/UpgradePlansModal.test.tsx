import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderEmbedded } from '@/features/dashboard/skins/embedded/components/embeddedTestUtils'
import type { ShopifyPlansResponse } from '@/features/billing/domain/shopifyPlans'
import { UpgradePlansModal } from './UpgradePlansModal'

const api = vi.hoisted(() => ({
  fetchShopifyPlans: vi.fn(),
  createShopifySubscription: vi.fn(),
}))

vi.mock('../../api/shopifyPlansApi', () => api)

const presence = vi.hoisted(() => ({
  value: { visible: false, connected: false, isLoading: false },
}))
vi.mock('@/features/whatsapp-connect', () => ({
  useOwnNumberPresence: () => presence.value,
}))

const OWN_POOLS = { starter: 200, basic: 2000, pro: 5000, business: 20000 }

function plansResponse(
  isFreePlanClaimed: boolean,
  currentPlanId: ShopifyPlansResponse['currentPlanId'] = null,
  withOwnPools = true
): ShopifyPlansResponse {
  const response: ShopifyPlansResponse = {
    billingManagement: { mode: 'shopify', canManageBilling: true },
    plans: [
      {
        id: 'starter',
        name: 'Akeed Starter',
        amount: 0,
        currencyCode: 'USD',
        includedVerifications: 40,
      },
      {
        id: 'basic',
        name: 'Akeed Basic',
        amount: 9.99,
        currencyCode: 'USD',
        includedVerifications: 400,
        allowanceVariesByCountry: true,
      },
      {
        id: 'pro',
        name: 'Akeed Pro',
        amount: 22.99,
        currencyCode: 'USD',
        includedVerifications: 1000,
      },
      {
        id: 'business',
        name: 'Akeed Scale',
        amount: 49.99,
        currencyCode: 'USD',
        includedVerifications: 2500,
      },
    ],
    isFreePlanClaimed,
    currentPlanId,
  }
  if (withOwnPools) {
    response.plans = response.plans.map((plan) => ({
      ...plan,
      ownNumberIncludedVerifications: OWN_POOLS[plan.id],
    }))
  }
  return response
}

async function renderModal(
  isFreePlanClaimed = true,
  currentPlanId: ShopifyPlansResponse['currentPlanId'] = null,
  withOwnPools = true
) {
  api.fetchShopifyPlans.mockResolvedValue(
    plansResponse(isFreePlanClaimed, currentPlanId, withOwnPools)
  )
  const onClose = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  renderEmbedded(
    <QueryClientProvider client={client}>
      <UpgradePlansModal
        open
        title="اختر باقتك"
        hostParam="host-1"
        onClose={onClose}
      />
    </QueryClientProvider>
  )
  await screen.findByRole('radiogroup', { name: 'الباقات' })
  return { onClose }
}

const radio = (name: string) =>
  screen.getByRole('radio', { name }) as HTMLInputElement

const FREE_USED = 'استُخدمت الرسائل المجانية في هذا المتجر.'

beforeEach(() => {
  vi.clearAllMocks()
  presence.value = { visible: false, connected: false, isLoading: false }
  api.createShopifySubscription.mockResolvedValue({
    confirmationUrl: '#approved',
  })
})

describe('UpgradePlansModal', () => {
  it('offers the three paid plans when the free plan is used', async () => {
    await renderModal(true)

    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(radio('الأساسية').checked).toBe(true)
    expect(radio('الاحترافية').checked).toBe(false)
    expect(radio('المتقدمة').checked).toBe(false)
    expect(screen.getByText(FREE_USED, { exact: false })).toBeTruthy()
    // Only Basic varies by country, and it shows this store's own count.
    expect(screen.getAllByText('محدد حسب دولتك')).toHaveLength(1)
    expect(screen.queryByText('البداية: 40 رسالة مجانية لمرة واحدة')).toBeNull()

    expect(screen.getByText('US$ 49.99')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
    expect(
      screen.getByText('ستنتقل إلى شوبيفاي للموافقة على الفاتورة.')
    ).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: /^اشترك في الأساسية · .US\$ 9\.99. شهرياً$/,
      })
    ).toBeTruthy()
    expect(screen.queryByText('موصى بها')).toBeNull()
  })

  it('names the selected plan and its price on the primary action', async () => {
    await renderModal(true)

    fireEvent.click(radio('الاحترافية'))

    expect(radio('الاحترافية').checked).toBe(true)
    expect(radio('الأساسية').checked).toBe(false)
    expect(
      screen.getByRole('button', {
        name: /^اشترك في الاحترافية · .US\$ 22\.99. شهرياً$/,
      })
    ).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: /اشترك في الأساسية/ })
    ).toBeNull()
  })

  it('activates the selected plan', async () => {
    await renderModal(true)
    fireEvent.click(radio('المتقدمة'))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /اشترك في المتقدمة/ }))
    })

    expect(api.createShopifySubscription).toHaveBeenCalledTimes(1)
    expect(api.createShopifySubscription).toHaveBeenCalledWith(
      'business',
      'host-1',
      { renew: false }
    )
  })

  it('keeps Starter selectable while the store can still claim it', async () => {
    await renderModal(false)

    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(radio('الأساسية').checked).toBe(true)
    expect(screen.queryByText(FREE_USED)).toBeNull()

    fireEvent.click(radio('البداية: 40 رسالة مجانية لمرة واحدة'))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'ابدأ مجاناً' }))
    })

    expect(api.createShopifySubscription).toHaveBeenCalledWith(
      'starter',
      'host-1',
      { renew: false }
    )
  })

  it('marks the current plan and selects the next one up', async () => {
    await renderModal(true, 'basic')

    expect(screen.getAllByText('باقتك الحالية')).toHaveLength(1)
    expect(radio('الاحترافية').checked).toBe(true)
    expect(screen.queryByText(/يبدأ التجديد/)).toBeNull()
  })

  it('subscribes to keep the plan during a paid-through period, never as a renewal', async () => {
    api.fetchShopifyPlans.mockResolvedValue({
      ...plansResponse(true, 'pro'),
      paidThroughAt: '2026-11-30T08:30:00.000Z',
    })
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    renderEmbedded(
      <QueryClientProvider client={client}>
        <UpgradePlansModal
          open
          title="اختر باقتك"
          hostParam="host-1"
          onClose={vi.fn()}
        />
      </QueryClientProvider>
    )
    await screen.findByRole('radiogroup', { name: 'الباقات' })
    fireEvent.click(radio('الاحترافية'))

    expect(screen.getByText(/أيامك المدفوعة من قبل إعادة التثبيت/)).toBeTruthy()
    expect(screen.queryByText(/يبدأ التجديد/)).toBeNull()
    const keep = screen.getByRole('button', {
      name: /^احتفظ بباقة الاحترافية · .US\$ 22\.99. شهرياً ابتداءً من /,
    })
    await act(async () => {
      fireEvent.click(keep)
    })

    expect(api.createShopifySubscription).toHaveBeenCalledWith(
      'pro',
      'host-1',
      { renew: false }
    )
  })

  it('renews the current plan when it is chosen', async () => {
    await renderModal(true, 'basic')
    fireEvent.click(radio('الأساسية'))

    expect(screen.getByText(/^يبدأ التجديد فترة جديدة/)).toBeTruthy()
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: /^جدِّد باقة الأساسية الآن · .US\$ 9\.99. شهرياً$/,
        })
      )
    })

    expect(api.createShopifySubscription).toHaveBeenCalledWith(
      'basic',
      'host-1',
      { renew: true }
    )
  })

  it('selects the top plan itself, as a renewal, on the top plan', async () => {
    await renderModal(true, 'business')

    expect(radio('المتقدمة').checked).toBe(true)
    expect(
      screen.getByRole('button', { name: /^جدِّد باقة المتقدمة الآن/ })
    ).toBeTruthy()
  })

  it('cancels through the secondary action', async () => {
    const { onClose } = await renderModal(true)

    fireEvent.click(screen.getByRole('button', { name: 'إلغاء' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(api.createShopifySubscription).not.toHaveBeenCalled()
  })
})

describe('UpgradePlansModal with the merchant number', () => {
  const OWN_LINE = /\+2,000\u2069? من رقمك الخاص/
  const META = 'وتحاسب Meta نشاطك التجاري بشكل منفصل عليها.'
  const pageText = () => document.body.textContent ?? ''

  it('keeps one allowance per plan while the own number is not offered', async () => {
    await renderModal(true)

    expect(pageText()).not.toMatch(OWN_LINE)
    expect(pageText()).not.toContain(META)
  })

  it('adds each plan\u2019s own-number pool as a second line', async () => {
    presence.value = { visible: true, connected: false, isLoading: false }
    await renderModal(true)

    expect(pageText()).toMatch(OWN_LINE)
    expect(pageText()).toMatch(/\+5,000\u2069? من رقمك الخاص/)
    expect(pageText()).toMatch(/\+20,000\u2069? من رقمك الخاص/)
    expect(screen.getAllByText('تُتاح عند ربط رقمك')).toHaveLength(3)
    expect(pageText()).toContain(META)
    // The Akeed allowance stays the headline, unchanged.
    expect(screen.getByText('400')).toBeTruthy()
  })

  it('says the pool is open once the number is connected', async () => {
    presence.value = { visible: true, connected: true, isLoading: false }
    await renderModal(true)

    expect(screen.getAllByText('رقمك مربوط')).toHaveLength(3)
  })

  it('shows no second line when an older backend sends no pool', async () => {
    presence.value = { visible: true, connected: false, isLoading: false }
    await renderModal(true, null, false)

    expect(pageText()).not.toMatch(OWN_LINE)
    expect(pageText()).not.toContain(META)
  })
})
