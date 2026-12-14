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

const OWN_POOLS = {
  starter: 200,
  lite: 0,
  basic: 2000,
  pro: 30000,
  business: 30000,
}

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
        id: 'lite',
        name: 'Akeed Lite',
        amount: 3.99,
        currencyCode: 'USD',
        includedVerifications: 150,
        allowanceVariesByCountry: true,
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
        includedVerifications: 1500,
        allowanceVariesByCountry: true,
      },
      {
        id: 'business',
        name: 'Akeed Scale',
        amount: 49.99,
        currencyCode: 'USD',
        includedVerifications: 3000,
        allowanceVariesByCountry: true,
      },
    ],
    isFreePlanClaimed,
    currentPlanId,
  }
  if (withOwnPools) {
    response.plans = response.plans.map((plan) => ({
      ...plan,
      ownNumberIncludedVerifications: OWN_POOLS[plan.id],
      ownNumberUnlimited: plan.id === 'pro' || plan.id === 'business',
    }))
  }
  return response
}

async function renderModal(
  isFreePlanClaimed = true,
  currentPlanId: ShopifyPlansResponse['currentPlanId'] = null,
  withOwnPools = true,
  extra: Partial<ShopifyPlansResponse> = {}
) {
  api.fetchShopifyPlans.mockResolvedValue({
    ...plansResponse(isFreePlanClaimed, currentPlanId, withOwnPools),
    ...extra,
  })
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
  it('offers the four paid plans in orders when the free plan is used', async () => {
    await renderModal(true)

    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(radio('الاقتصادية').checked).toBe(false)
    expect(radio('الأساسية').checked).toBe(true)
    expect(radio('الاحترافية').checked).toBe(false)
    expect(radio('المتقدمة').checked).toBe(false)
    expect(screen.getByText(FREE_USED, { exact: false })).toBeTruthy()
    // Every paid plan varies by country; Lite's figure is exact, the rest "up to".
    expect(screen.getAllByText('محدد حسب دولتك')).toHaveLength(4)
    expect(screen.getAllByText('حتى')).toHaveLength(3)
    expect(screen.getAllByText('طلب / شهريًا')).toHaveLength(4)
    expect(screen.getByText('150')).toBeTruthy()
    expect(screen.queryByText(/البداية: 40/)).toBeNull()

    expect(screen.getByText('US$ 3.99')).toBeTruthy()
    expect(screen.getByText('US$ 49.99')).toBeTruthy()
    // Lite's four, then what each plan adds (own-number lines hidden here).
    expect(screen.getByText('تأكيد الطلبات')).toBeTruthy()
    expect(screen.getByText('كل ما في الاقتصادية، بالإضافة إلى')).toBeTruthy()
    expect(screen.getByText('إشعارات الشحن')).toBeTruthy()
    expect(screen.getByText('دعم فني بأولوية')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(4 + 3 + 1 + 1)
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

  it("shows the store's own Pro and Scale allowances from the API", async () => {
    // A Moroccan store: the backend already resolved its country figures.
    const own: Record<string, number> = {
      lite: 120,
      basic: 300,
      pro: 800,
      business: 2000,
    }
    const base = plansResponse(true)
    await renderModal(true, null, true, {
      plans: base.plans.map((plan) => ({
        ...plan,
        includedVerifications: own[plan.id] ?? plan.includedVerifications,
      })),
    })

    expect(screen.getByText('800')).toBeTruthy()
    expect(screen.getByText('2,000')).toBeTruthy()
    expect(screen.queryByText('1,500')).toBeNull()
    expect(screen.queryByText('3,000')).toBeNull()
  })

  it.each([
    [4000, '4,000'],
    [3000, '3,000'],
  ])('shows a Scale allowance of %i from the API', async (limit, displayed) => {
    const base = plansResponse(true)
    await renderModal(true, null, true, {
      plans: base.plans.map((plan) =>
        plan.id === 'business'
          ? { ...plan, includedVerifications: limit }
          : plan
      ),
    })
    expect(screen.getByText(displayed)).toBeTruthy()
    expect(screen.queryByText(limit === 4000 ? '3,000' : '4,000')).toBeNull()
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

    expect(screen.getAllByRole('radio')).toHaveLength(5)
    expect(radio('الأساسية').checked).toBe(true)
    expect(screen.queryByText(FREE_USED)).toBeNull()
    expect(screen.getByText('البداية: 40 طلبًا مجانًا لمرة واحدة')).toBeTruthy()

    fireEvent.click(radio('البداية: 40 طلبًا مجانًا لمرة واحدة'))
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

  it('shows the reset date on the current hosted plan and checks out another plan', async () => {
    await renderModal(true, 'business', true, {
      billingCheckoutMode: 'hosted',
      periodEnd: '2026-10-21',
    })

    expect(radio('المتقدمة').checked).toBe(true)
    expect(
      screen.getByText(/يتجدد رصيدك إلى .* في 21 أكتوبر 2026/)
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /جدِّد|اشترك/ })).toBeNull()
    expect(api.createShopifySubscription).not.toHaveBeenCalled()

    fireEvent.click(radio('الاحترافية'))
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /اشترك في الاحترافية/ })
      )
    })
    expect(api.createShopifySubscription).toHaveBeenCalledWith(
      'pro',
      'host-1',
      {
        renew: false,
      }
    )
  })

  it('lets a store subscribe again during paid-through days, saying Shopify charges today', async () => {
    await renderModal(true, 'pro', true, {
      billingCheckoutMode: 'hosted',
      paidThroughAt: '2027-01-10T12:00:00Z',
    })
    fireEvent.click(radio('الاحترافية'))

    expect(screen.getByText(/^أيامك المدفوعة مستمرة حتى/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /احتفظ/ })).toBeNull()
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /اشترك في الاحترافية/ })
      )
    })
    expect(api.createShopifySubscription).toHaveBeenCalledTimes(1)
  })

  it('cancels through the secondary action', async () => {
    const { onClose } = await renderModal(true)

    fireEvent.click(screen.getByRole('button', { name: 'إلغاء' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(api.createShopifySubscription).not.toHaveBeenCalled()
  })
})

describe('UpgradePlansModal with the merchant number', () => {
  const BASIC_LINE = 'رقم واتساب الخاص بك (2,000 رسالة)'
  const UNLIMITED = 'رسائل غير محدودة من رقمك'
  const META = 'وتحاسب Meta نشاطك التجاري بشكل منفصل عليها.'
  const pageText = () => document.body.textContent ?? ''

  it('leaves out own-number lines while the own number is not offered', async () => {
    await renderModal(true)

    expect(screen.queryByText(BASIC_LINE)).toBeNull()
    expect(screen.queryByText(UNLIMITED)).toBeNull()
    expect(pageText()).not.toContain(META)
  })

  it('shows Basic\u2019s own-number messages and unlimited on Pro and Scale', async () => {
    presence.value = { visible: true, connected: false, isLoading: false }
    await renderModal(true)

    expect(screen.getByText(BASIC_LINE)).toBeTruthy()
    expect(screen.getAllByText(UNLIMITED)).toHaveLength(2)
    // The hidden fair-use cap is never shown.
    expect(pageText()).not.toContain('30,000')
    // The Akeed figure stays the headline.
    expect(screen.getByText('400')).toBeTruthy()
  })
})
