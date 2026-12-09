import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { renderEmbedded } from '@/features/dashboard/skins/embedded/components/embeddedTestUtils'
import type { EmbeddedSettingsModel } from '@/features/settings/domain/useEmbeddedSettings'
import { settingsResponseFixture } from '@/features/settings/testing/settingsFixture'
import { extraMessagesView } from '@/features/billing/testing/extraMessagesFixture'
import { PlanTab } from './PlanTab'

const extraMessagesApi = vi.hoisted(() => ({
  fetchExtraMessages: vi.fn(),
  updateExtraMessages: vi.fn(),
  dismissExtraMessagesPrompt: vi.fn(),
}))
vi.mock('@/features/billing/api/extraMessagesApi', () => extraMessagesApi)

type FixtureOverrides = NonNullable<
  Parameters<typeof settingsResponseFixture>[0]
>

function renderTab(
  overrides: FixtureOverrides = {},
  model: Partial<EmbeddedSettingsModel> = {}
) {
  const subscribe = vi.fn()
  renderEmbedded(
    <PlanTab
      model={
        {
          subscribingPlanId: null,
          planError: null,
          dismissPlanError: vi.fn(),
          subscribe,
          ...model,
        } as unknown as EmbeddedSettingsModel
      }
      data={settingsResponseFixture(overrides)}
    />
  )
  return { subscribe }
}

const button = (name: string) =>
  screen.getByRole('button', { name }) as HTMLButtonElement

function primaryButtons() {
  return screen
    .getAllByRole('button')
    .filter((element) => element.className.includes('variantPrimary'))
}

const PAID_NEAR_LIMIT: FixtureOverrides = {
  state: { billingPlanId: 'basic' },
  billing: {
    usage: {
      used: 264,
      limit: 300,
      periodStart: '2026-09-21',
      periodEnd: '2026-10-21',
    },
    messagesSentLast30Days: 264,
  },
}

describe('PlanTab', () => {
  beforeEach(() => {
    extraMessagesApi.fetchExtraMessages.mockResolvedValue(
      extraMessagesView({ offered: false, rateMicros: null, capLimits: null })
    )
  })

  it('shows the free plan as a one-time allowance, with no recommendation', () => {
    renderTab({
      billing: {
        usage: {
          used: 1,
          limit: 30,
          periodStart: '2026-10-01',
          periodEnd: null,
        },
        messagesSentLast30Days: 0,
      },
    })

    expect(screen.getByText('باقتك الحالية: البداية')).toBeTruthy()
    expect(screen.getByText('مجانية')).toBeTruthy()
    expect(screen.getByText('من 30 رسالة مستخدمة')).toBeTruthy()
    expect(screen.getByText('متبقي 29 رسالة')).toBeTruthy()
    expect(screen.getByText(/رصيد تجريبي لمرة واحدة ولا يتجدد/)).toBeTruthy()
    expect(screen.queryByText(/يتجدد رصيدك إلى/)).toBeNull()

    expect(screen.getByText('اختر باقتك')).toBeTruthy()
    expect(screen.getByText('US$ 9.99')).toBeTruthy()
    expect(screen.getByText('US$ 22.99')).toBeTruthy()
    expect(screen.getByText('US$ 49.99')).toBeTruthy()
    expect(screen.getByText('2,500')).toBeTruthy()
    expect(screen.getAllByText('طلب / شهريًا').length).toBeGreaterThan(0)
    expect(screen.getByText('المتقدمة')).toBeTruthy()

    expect(screen.queryByText('الأنسب لاستخدامك')).toBeNull()
    expect(primaryButtons()).toEqual([button('اشترك في الأساسية')])

    // Each card lists what its plan adds; no shared list or rules card.
    expect(screen.queryByText('كل الباقات تشمل')).toBeNull()
    expect(screen.getByText('إشعارات الشحن')).toBeTruthy()
    expect(screen.getByText('دعم فني بأولوية')).toBeTruthy()
    expect(
      screen.getByText('الدفع عبر فاتورة شوبيفاي. يمكنك تغيير باقتك في أي وقت.')
    ).toBeTruthy()
  })

  it('shows a Pro store the 1,000 its subscription keeps, as the API reports it', () => {
    // A Moroccan Pro store from before the Pro change: the API resolves its
    // plan at 1,000 (new Moroccan Pro stores get 800) and its usage limit too.
    renderTab({
      state: { billingPlanId: 'pro' },
      billing: {
        currentPlanId: 'pro',
        usage: {
          used: 400,
          limit: 1000,
          periodStart: '2026-12-01',
          periodEnd: '2026-12-31',
        },
        messagesSentLast30Days: 400,
      },
    })

    expect(screen.getByText('باقتك الحالية: الاحترافية')).toBeTruthy()
    expect(screen.getByText('متبقي 600 رسالة')).toBeTruthy()
    expect(screen.getByText('1,000')).toBeTruthy()
    expect(screen.queryByText('800')).toBeNull()
  })

  it('shows a paid plan near its limit with the renewal date and one recommendation', () => {
    renderTab(PAID_NEAR_LIMIT)

    expect(screen.getByText('باقتك الحالية: الأساسية')).toBeTruthy()
    expect(screen.getByText('شهرية')).toBeTruthy()
    // The banner title and the usage row both state what is left.
    expect(screen.getAllByText('متبقي 36 رسالة')).toHaveLength(2)
    expect(
      screen.getByText(/حتى يتجدد رصيدك في 21 أكتوبر 2026، أو حتى تنتقل/)
    ).toBeTruthy()
    expect(
      screen.getByText(
        'يتجدد رصيدك إلى 300 رسالة في 21 أكتوبر 2026، ثم كل 30 يوماً. الرسائل غير المستخدمة لا تُرحَّل.'
      )
    ).toBeTruthy()
    expect(screen.queryByText(/رصيد تجريبي لمرة واحدة/)).toBeNull()

    expect(screen.getAllByText('الأنسب لاستخدامك')).toHaveLength(1)
    expect(screen.getByText('أرسلت 264 رسالة في آخر 30 يوماً.')).toBeTruthy()
    expect(primaryButtons()).toEqual([button('اشترك في الاحترافية')])
  })

  it('renews the live paid plan and subscribes to another', () => {
    const { subscribe } = renderTab(PAID_NEAR_LIMIT)

    expect(screen.queryByRole('button', { name: 'باقتك الحالية' })).toBeNull()
    expect(screen.getByText(/^يبدأ التجديد فترة جديدة/)).toBeTruthy()
    fireEvent.click(button('جدِّد باقة الأساسية الآن'))
    expect(subscribe).toHaveBeenCalledWith('basic', { renew: true })

    fireEvent.click(button('اشترك في الاحترافية'))
    expect(subscribe).toHaveBeenCalledWith('pro')
  })

  it("sends a paid store on Shopify's plan page there, with no plan cards", () => {
    const { subscribe } = renderTab({
      ...PAID_NEAR_LIMIT,
      state: { ...PAID_NEAR_LIMIT.state, billingCheckoutMode: 'hosted' },
    })

    expect(
      screen.getByText(/يتجدد رصيدك إلى .* في 21 أكتوبر 2026/)
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /جدِّد باقة/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'باقتك الحالية' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'اشترك في الاحترافية' })
    ).toBeNull()
    fireEvent.click(button('تغيير الباقة'))
    expect(subscribe).toHaveBeenCalledWith('basic')
  })

  it("keeps the plan cards for a Starter store on Shopify's plan page", () => {
    const { subscribe } = renderTab({
      state: { billingPlanId: 'starter', billingCheckoutMode: 'hosted' },
    })

    expect(screen.queryByRole('button', { name: 'تغيير الباقة' })).toBeNull()
    fireEvent.click(button('اشترك في الاحترافية'))
    expect(subscribe).toHaveBeenCalledWith('pro')
  })

  it('shows the extra-message switch to a store that is offered it', async () => {
    extraMessagesApi.fetchExtraMessages.mockResolvedValue(
      extraMessagesView({ planId: 'basic', rateMicros: 30_000 })
    )
    renderTab({
      ...PAID_NEAR_LIMIT,
      state: { ...PAID_NEAR_LIMIT.state, billingCheckoutMode: 'hosted' },
    })

    expect(await screen.findByText('الرسائل الإضافية')).toBeTruthy()
    expect(button('تفعيل')).toBeTruthy()
  })

  it('offers to keep the plan during a paid-through period, with no renewal', () => {
    const { subscribe } = renderTab({
      state: { billingPlanId: 'pro' },
      billing: {
        currentPlanId: 'pro',
        paidThroughAt: '2026-11-30T08:30:00.000Z',
        usage: {
          used: 180,
          limit: 1000,
          periodStart: '2026-10-31',
          periodEnd: '2026-11-30',
        },
        messagesSentLast30Days: 180,
      },
    })

    expect(screen.getByText(/أيامك المدفوعة من قبل إعادة التثبيت/)).toBeTruthy()
    expect(screen.queryByText(/يتجدد رصيدك إلى/)).toBeNull()
    expect(screen.queryByRole('button', { name: /جدِّد باقة/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'باقتك الحالية' })).toBeNull()
    fireEvent.click(button('اشترك في الاحترافية'))
    expect(subscribe).toHaveBeenCalledWith('pro')
  })

  it('disables the hosted plan change until the existing paid period expires', () => {
    const { subscribe } = renderTab({
      ...PAID_NEAR_LIMIT,
      state: { ...PAID_NEAR_LIMIT.state, billingCheckoutMode: 'hosted' },
      billing: {
        ...PAID_NEAR_LIMIT.billing,
        paidThroughAt: '2027-01-10T12:00:00Z',
      },
    })

    expect(screen.getByText(/^فترتك المدفوعة سابقًا مستمرة حتى/)).toBeTruthy()
    expect(button('تغيير الباقة').getAttribute('aria-disabled')).toBe('true')
    expect(subscribe).not.toHaveBeenCalled()
  })

  it('offers the lapsed plan again and hides its old usage', () => {
    const { subscribe } = renderTab({
      ...PAID_NEAR_LIMIT,
      state: { billingPlanId: 'basic', billingStatus: 'cancelled' },
      billing: { ...PAID_NEAR_LIMIT.billing, currentPlanId: null },
    })

    expect(
      screen.queryByRole('button', { name: 'جدِّد باقة الأساسية الآن' })
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'باقتك الحالية' })).toBeNull()
    expect(screen.getByText('مفيش باقة نشطة')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
    fireEvent.click(button('اشترك في الأساسية'))
    expect(subscribe).toHaveBeenCalledWith('basic')

    fireEvent.click(button('اشترك في الاحترافية'))
    expect(subscribe).toHaveBeenCalledWith('pro')
  })

  it('moves the primary button up when the store is on the plan that fits', () => {
    renderTab({
      ...PAID_NEAR_LIMIT,
      billing: { ...PAID_NEAR_LIMIT.billing, messagesSentLast30Days: 120 },
    })

    expect(screen.getAllByText('الأنسب لاستخدامك')).toHaveLength(1)
    expect(primaryButtons()).toEqual([button('اشترك في الاحترافية')])
  })

  it('offers no plans to a store the Akeed team bills', () => {
    renderTab({
      state: {
        billingManagement: { mode: 'manual', canManageBilling: false },
      },
    })

    expect(screen.getByText(/تتم إدارة باقتك من فريق أكيد/)).toBeTruthy()
    expect(screen.queryByText('اختر باقتك')).toBeNull()
    expect(screen.queryByRole('button', { name: /اشترك في/ })).toBeNull()
  })
})
