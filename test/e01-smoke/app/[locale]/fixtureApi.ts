import type {
  DashboardStats,
  VerificationItem,
  LifecycleStatus,
  VerificationStatus,
} from '@/features/dashboard/model/dashboard.model'
import type { CancelOrderResponse } from '@/shared/types/commerce-outcome.model'
import { ApiError, createApiError } from '@/shared/lib/http'
import { tipsFixtureRequest } from './tipsFixture'

import { billingFixtureRequest } from './billingFixture'
import { adminBillingFixtureRequest } from './adminBillingFixture'
import { adminStoresFixtureRequest } from './adminStoresFixture'
import {
  isOnboardingFixture,
  onboardingFixtureRequest,
} from './onboardingFixture'
import { manualOrderFixtureRequest } from './manual-order/manualOrderFixture'
import {
  isOrderSyncFixture,
  orderSyncCreditsResponse,
  orderSyncRequest,
} from './order-sync/orderSyncFixture'
import {
  isOrderImportFixture,
  orderImportCreditSummary,
  orderImportFixtureRequest,
  orderImportFixtureUpload,
} from './imports/orderImportFixture'
import {
  isVerificationFixture,
  verificationFixtureRequest,
} from './verifications/verificationFixture'
import {
  embeddedDashboardRequest,
  isEmbeddedDashboardFixture,
} from './embedded-dashboard/embeddedDashboardFixture'
import {
  firstRunApiGet,
  firstRunFetch,
  isFirstRunFixture,
} from './first-run/firstRunFixture'
import {
  isSettingsBillingFixture,
  settingsBillingApi,
  settingsBillingFetch,
} from './settingsBillingFixture'
import {
  isWhatsappSenderUrl,
  whatsappSenderRequest,
} from './whatsappSenderFixture'

/** Pages that show the WhatsApp tab or its billing facts. */
function usesWhatsappFixture() {
  if (typeof window === 'undefined') return false
  return (
    isSettingsBillingFixture() ||
    window.location.pathname.endsWith('/whatsapp-tab')
  )
}

export function fetchWithAuth(url: string, options: RequestInit = {}) {
  if (
    typeof window !== 'undefined' &&
    window.location.pathname.includes('/admin-template-preparation')
  ) {
    if (!url.startsWith('/api/admin/templates'))
      throw new Error('Unexpected admin fixture request')
    return fetch(url, options)
  }
  if (isFirstRunFixture()) return firstRunFetch(url, options)
  if (isSettingsBillingFixture()) return settingsBillingFetch(url, options)
  if (url.startsWith('/api/onboarding/'))
    return onboardingFixtureRequest(url, options)
  if (
    isOnboardingFixture() &&
    (url === '/api/settings' || url === '/api/billing/credits')
  )
    return onboardingFixtureRequest(url, options)
  if (url.startsWith('/api/order-imports'))
    return orderImportFixtureRequest(url, options)
  if (
    (isOrderImportFixture() || isVerificationFixture()) &&
    url === '/api/billing/credits'
  )
    return billingFixtureRequest(url, options)
      .then((response) => response.json() as Promise<Record<string, unknown>>)
      .then((summary) => Response.json(orderImportCreditSummary(summary)))
  if (isOrderSyncFixture() && url === '/api/billing/credits')
    return orderSyncCreditsResponse()
  const adminStores = adminStoresFixtureRequest(url)
  if (adminStores) return Promise.resolve(adminStores)
  return url.startsWith('/api/admin/')
    ? adminBillingFixtureRequest(url, options)
    : billingFixtureRequest(url, options)
}

/**
 * The onboarding shell's sign-out, inert here: the fixture has no session.
 * It only returns to the fixture index.
 */
export const auth = {
  signOut: async () => undefined,
  getLoginPath: (locale: string) => `/${locale}`,
  getDashboardPath: (locale: string) => `/${locale}/dashboard`,
  // The standalone shell's identity, for the first-run greeting and sidebar.
  getCurrentUser: async () => ({
    email: 'ahmed@noorstore.com',
    user_metadata: { full_name: 'أحمد حافظ', company_name: 'متجر نور' },
  }),
}

type FixtureResult = 'failure' | 'role_denied' | 'success'
type FixtureRole = 'owner' | 'admin' | 'viewer'
type FixtureState = {
  order: VerificationItem
  retryOrderStatus: VerificationStatus | 'blocked'
  result: FixtureResult
  role: FixtureRole
  pending?: () => void
  counts: {
    cancellations: number
    lists: number
    retries: number
    stats: number
  }
}

const fixtureGlobal = globalThis as typeof globalThis & {
  __akeedCancellationFixture?: FixtureState
}

function getFixtureState(): FixtureState {
  fixtureGlobal.__akeedCancellationFixture ??= {
    order: {
      id: 'e01-synthetic-verification',
      status: 'no_reply',
      capabilities: [
        { action: 'merchant_no_reply_cancellation', supported: true },
      ],
      order_id: 'e01-synthetic-order',
      order_number: 'E01-FIXTURE',
      is_test: false,
      customer_name: 'Synthetic fixture',
      customer_phone: null,
      total_price: '12.50',
      currency: 'USD',
      created_at: '2026-05-15T12:00:00Z',
      last_sent_at: null,
      delivered_at: null,
      read_at: null,
      confirmed_at: null,
      canceled_at: null,
      expired_at: null,
      no_reply_at: '2026-05-16T12:00:00Z',
      follow_up_attempts: 1,
      follow_up_sent_at: null,
      reason: null,
    },
    result: 'failure',
    role: 'owner',
    retryOrderStatus: 'blocked',
    counts: { cancellations: 0, lists: 0, retries: 0, stats: 0 },
  }
  return fixtureGlobal.__akeedCancellationFixture
}

function getSelectedRole(fixture: FixtureState): FixtureRole {
  if (typeof document === 'undefined') return fixture.role
  const value = (
    document.getElementById('fixture-role') as HTMLSelectElement | null
  )?.value
  return value === 'owner' || value === 'admin' || value === 'viewer'
    ? value
    : fixture.role
}

function getSelectedResult(fixture: FixtureState): FixtureResult {
  if (typeof document === 'undefined') return fixture.result
  const value = (
    document.getElementById('fixture-result') as HTMLSelectElement | null
  )?.value
  return value === 'failure' || value === 'role_denied' || value === 'success'
    ? value
    : fixture.result
}

function isStandaloneFixture(): boolean {
  if (typeof document === 'undefined') return false
  return (
    (document.getElementById('fixture-skin') as HTMLSelectElement | null)
      ?.value === 'standalone'
  )
}

export function setFixtureResult(value: FixtureResult) {
  getFixtureState().result = value
}
export function setFixtureRole(value: FixtureRole) {
  getFixtureState().role = value
}
export function setFixtureCapability(value: string) {
  getFixtureState().order.capabilities =
    value === 'legacy'
      ? undefined
      : [
          {
            action: 'merchant_no_reply_cancellation',
            supported: value === 'supported',
          },
        ]
}
export function settleFixture() {
  const fixture = getFixtureState()
  fixture.pending?.()
  fixture.pending = undefined
}
export function fixtureCounts() {
  const fixture = getFixtureState()
  return { ...fixture.counts, pending: Boolean(fixture.pending) }
}

function fixtureVerifications(fixture: FixtureState): VerificationItem[] {
  const verification = fixture.order
  const retryPending = fixture.retryOrderStatus === 'pending'
  return [
    {
      ...verification,
      customer_phone: verification.customer_phone ?? '+201000000001',
    },
    {
      id: 'e01-retry-verification',
      // `blocked` is a retry-guard state, never a row status: a send that was
      // refused for a resolvable reason surfaces as `failed` with a reason.
      status: retryPending ? 'pending' : 'failed',
      reason: retryPending ? null : 'plan_limit_reached',
      capabilities: [
        { action: 'merchant_no_reply_cancellation', supported: false },
        { action: 'retry_verification', supported: !retryPending },
      ],
      order_id: 'e01-retry-order',
      order_number: 'E01-RETRY',
      is_test: true,
      customer_name: 'Synthetic test customer',
      customer_phone: '+201000000002',
      total_price: '25.00',
      currency: 'USD',
      created_at: '2026-05-16T12:00:00Z',
      last_sent_at: null,
      delivered_at: null,
      read_at: null,
      confirmed_at: null,
      canceled_at: null,
      expired_at: null,
      no_reply_at: null,
      follow_up_attempts: 0,
      follow_up_sent_at: null,
    },
  ]
}

function fixtureStats(fixture: FixtureState): DashboardStats {
  const rows = fixtureVerifications(fixture)
  const countStatuses = (statuses: LifecycleStatus[]) =>
    rows.filter((row) => statuses.includes(row.status)).length

  return {
    date_range: 'last_30_days',
    reporting_timezone: 'Africa/Cairo',
    source: {
      status: 'connected',
      integration_id: 'fixture-source',
      platform_type: 'standalone',
    },
    automation: {
      is_auto_verify_enabled: true,
      follow_up_enabled: true,
      quiet_hours_enabled: false,
    },
    totals: {
      total: rows.length,
      in_progress: countStatuses(['pending', 'sent', 'delivered', 'read']),
      needs_attention: countStatuses(['failed', 'expired', 'no_reply']),
      pending: countStatuses(['pending']),
      failed: countStatuses(['failed']),
      awaiting_reply: countStatuses(['sent', 'delivered', 'read', 'no_reply']),
      confirmed: countStatuses(['confirmed']),
      canceled: countStatuses(['canceled']),
      customer_canceled: 0,
      sent: 1,
      delivered: 0,
      read: 0,
      follow_ups_sent: 1,
      reply_rate: 0,
      confirmation_rate: 0,
    },
    usage: {
      used: 2,
      limit: 100,
      period_start: '2026-05-01T00:00:00Z',
      period_end: '2026-06-01T00:00:00Z',
    },
    savings: {
      avg_shipping_cost: 3,
      currency: 'USD',
      money_saved: fixture.order.status === 'canceled' ? 3 : 0,
    },
  }
}

export function uploadWithAuth(
  url: string,
  options: {
    body: FormData
    signal?: AbortSignal
    onUploadProgress?: (fraction: number) => void
  }
) {
  if (url !== '/api/order-imports')
    throw new Error(`Unexpected fixture upload: ${url}`)
  return orderImportFixtureUpload(options)
}

/** Same origin: the connect page's ticket requests reach this app's route handlers. */
export function getApiBaseUrl(): string {
  return ''
}

/** The isolated fixture has no Shopify session to prime. */
export function primeShopifySessionToken(token: string): void {
  void token
}

const WHATSAPP_SENDER_FIXTURE = {
  available: true,
  appId: '999653349077771',
  configId: '2344392272632365',
  canConnect: true,
}

export const api = {
  async put<T>(url: string, data?: unknown): Promise<T> {
    if (isEmbeddedDashboardFixture())
      return embeddedDashboardRequest<T>('PUT', url, data)
    throw new Error(`Blocked fixture PUT: ${url}`)
  },
  async patch<T>(url: string, data?: unknown): Promise<T> {
    if (isWhatsappSenderUrl(url) && usesWhatsappFixture())
      return whatsappSenderRequest<T>('PATCH', url, data)
    if (isSettingsBillingFixture())
      return settingsBillingApi<T>('PATCH', url, data)
    throw new Error(`Blocked fixture PATCH: ${url}`)
  },
  async get<T>(url: string): Promise<T> {
    if (isIntegratedChangeRequest(url))
      return integratedChangeRequest<T>('GET', url)
    if (url.startsWith('/api/tips')) return tipsFixtureRequest<T>('GET', url)
    if (isWhatsappSenderUrl(url) && usesWhatsappFixture())
      return whatsappSenderRequest<T>('GET', url)
    if (url === '/api/whatsapp-sender') return WHATSAPP_SENDER_FIXTURE as T
    if (url === '/api/whatsapp-sender/connection')
      return { connection: null } as T
    if (isFirstRunFixture()) return firstRunApiGet<T>(url)
    if (isSettingsBillingFixture()) return settingsBillingApi<T>('GET', url)
    if (isEmbeddedDashboardFixture())
      return embeddedDashboardRequest<T>('GET', url)
    if (isOrderSyncFixture()) return orderSyncRequest<T>('GET', url)
    if (isVerificationFixture())
      return verificationFixtureRequest<T>('GET', url)
    const fixture = getFixtureState()
    if (url.startsWith('/api/verifications/stats?')) {
      fixture.counts.stats++
      return { stats: fixtureStats(fixture) } as T
    }
    if (url.startsWith('/api/verifications?')) {
      fixture.counts.lists++
      const selectedRole = getSelectedRole(fixture)
      const canWrite = selectedRole === 'owner' || selectedRole === 'admin'
      const requestedStatuses = new URL(
        url,
        'http://fixture.local'
      ).searchParams
        .get('status')
        ?.split(',')
      const rows = fixtureVerifications(fixture).filter(
        (row) => !requestedStatuses || requestedStatuses.includes(row.status)
      )
      return {
        data: rows,
        next_cursor: null,
        total_count: rows.length,
        page_context: {
          source: {
            status: 'connected',
            integration_id: 'fixture-source',
            platform_type: 'standalone',
          },
          reporting_timezone: 'Africa/Cairo',
          automation: {
            is_auto_verify_enabled: true,
            follow_up_enabled: true,
            quiet_hours_enabled: false,
          },
          permissions: {
            can_send_test_verification: canWrite,
            can_cancel_orders: canWrite,
            can_create_manual_order: canWrite,
            can_retry_verifications: canWrite,
          },
        },
      } as T
    }
    throw new Error(`Unexpected fixture GET: ${url}`)
  },
  async post<T>(
    url: string,
    data?: unknown,
    options: RequestInit = {}
  ): Promise<T> {
    if (url.startsWith('/api/tips')) return tipsFixtureRequest<T>('POST', url)
    if (
      isWhatsappSenderUrl(url) &&
      url !== '/api/whatsapp-sender/connect-ticket' &&
      usesWhatsappFixture()
    )
      return whatsappSenderRequest<T>('POST', url, data)
    if (url === '/api/whatsapp-sender/connect-ticket') {
      const locale = (data as { locale?: string } | undefined)?.locale ?? 'en'
      return {
        connectUrl: `${window.location.origin}/${locale}/whatsapp-connect?ticket=${'T'.repeat(43)}`,
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      } as T
    }
    if (isIntegratedChangeRequest(url))
      return integratedChangeRequest<T>('POST', url, data)
    if (isEmbeddedDashboardFixture())
      return embeddedDashboardRequest<T>('POST', url, data)
    if (isSettingsBillingFixture() && url === '/api/settings/deposit/preview')
      return {
        language: 'en',
        body: 'Please send a deposit of EGP 100 for order #1201 to confirm it.',
        button: null,
        orderNumber: '1201',
        orderTotal: 'EGP 1,450',
        depositAmount: 'EGP 100',
      } as T
    if (isOrderSyncFixture()) return orderSyncRequest<T>('POST', url, data)
    if (isVerificationFixture())
      return verificationFixtureRequest<T>('POST', url)
    if (url === '/api/orders') {
      return manualOrderFixtureRequest<T>(data, options)
    }
    const fixture = getFixtureState()
    if (url === '/api/orders/e01-retry-order/verification/retry') {
      fixture.counts.retries++
      await new Promise<void>((resolve) => {
        fixture.pending = resolve
      })
      const selectedResult = getSelectedResult(fixture)
      if (selectedResult === 'failure') {
        throw new Error('Synthetic retry failure')
      }
      if (selectedResult === 'role_denied') {
        throw new ApiError(
          'Owner or admin role is required to retry verification.',
          403,
          'MANUAL_ORDER_RETRY_ROLE_REQUIRED'
        )
      }
      fixture.retryOrderStatus = 'pending'
      return {
        orderId: 'e01-retry-order',
        verificationId: 'e01-retry-verification',
        lifecycle: {
          status: 'pending',
          reason: null,
          verification_id: 'e01-retry-verification',
          retryable: false,
        },
        duplicate: false,
      } as T
    }
    if (url !== '/api/verifications/e01-synthetic-verification/cancel') {
      throw new Error(`Blocked fixture POST: ${url}`)
    }
    fixture.counts.cancellations++
    await new Promise<void>((resolve) => {
      fixture.pending = resolve
    })
    const selectedResult = getSelectedResult(fixture)
    if (selectedResult === 'failure') {
      throw new Error('Synthetic cancellation failure')
    }
    if (selectedResult === 'role_denied') {
      throw new ApiError(
        'Owner or admin role is required to cancel an order.',
        403,
        'VERIFICATION_ROLE_REQUIRED'
      )
    }
    fixture.order.cancellation_operation = isStandaloneFixture()
      ? { status: 'applied' }
      : {
          status: 'pending_provider_operation',
          providerOperationId: 'e01-synthetic-job-reference',
        }
    fixture.order.status = 'canceled'
    fixture.order.canceled_at = '2026-05-17T12:00:00Z'
    const response = {
      success: true,
      status: 'canceled',
      verificationId: fixture.order.id,
      ...(fixture.order.cancellation_operation.status ===
      'pending_provider_operation'
        ? {
            providerOperationId:
              fixture.order.cancellation_operation.providerOperationId,
          }
        : {}),
      operation: fixture.order.cancellation_operation,
    } satisfies CancelOrderResponse
    return response as T
  },
}

function isIntegratedChangeRequest(url: string) {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('scenario') ===
      'integrated' &&
    /^\/api\/verifications(?:[/?]|$)/.test(url)
  )
}

async function integratedChangeRequest<T>(
  method: 'GET' | 'POST',
  url: string,
  data?: unknown
): Promise<T> {
  const response = await fetch('/cr05-api' + url, {
    method,
    headers: {
      Authorization: 'Bearer cr05-browser',
      'Content-Type': 'application/json',
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  })
  if (!response.ok) throw await createApiError(response)
  return response.json() as Promise<T>
}
