import type {
  CapacitySummary,
  ChangeRequestSummary,
  DashboardOverview,
  VerificationItem,
} from '@/features/dashboard/model/dashboard.model'
import { ApiError } from '@/shared/lib/http'
import type { ExtraMessagesView } from '@/features/billing/domain/extraMessages'
import { extraMessagesView } from '@/features/billing/testing/extraMessagesFixture'
import type { DepositDetail } from '@/features/deposits'

/*
 * The embedded dashboard and confirmations list over synthetic data shaped
 * like the redesign mockups: 28 orders in the period, 19 confirmed, 6 canceled
 * by the customer and 3 waiting on the merchant. No network, no provider.
 *
 * Scenarios (`?scenario=`): `empty` (a new shop), `error` (every read fails),
 * `limit` (plan used up), `quiet` (usage under 80%), `viewer` (read-only role),
 * `blocked-basic` and `blocked-scale` (an order waits on a used-up paid plan,
 * which the banner and plan picker offer to renew; add `&free=available` to
 * show an unclaimed Starter), `race` (the customer
 * settles every change request before the merchant's action lands).
 * `deposit` and `deposit-viewer` show an EGP order with a synthetic receipt.
 * `risky` adds a Risky customer's unsent order (Hold, Ask for deposit in its
 * menu) and a held Risky order in needs action (Send, Ask for deposit, Cancel).
 *
 * `extra=` makes the shop a Pro store on Shopify's plan page and picks its
 * extra-message state: `offer` (80% used, off), `off` (used up, 12 orders
 * waiting), `on`, `near` (90% of the limit), `cap` (limit reached, 3
 * waiting), `rate` (a raised rate to accept) or `trial`.
 *
 * Three orders carry an open change request: one whose customer was told,
 * one told nothing (no balance) whose updated confirmation failed for the
 * same reason, and one without a usable phone whose resend waits for quiet
 * hours.
 */

/** The standalone pages read the same synthetic backend as the embedded one. */
const FIXTURE_PATHS = [
  '/embedded-dashboard',
  '/standalone-dashboard',
  '/standalone-confirmations',
]

export function isEmbeddedDashboardFixture() {
  return (
    typeof window !== 'undefined' &&
    FIXTURE_PATHS.some((path) => window.location.pathname.endsWith(path))
  )
}

function scenario() {
  return new URLSearchParams(window.location.search).get('scenario') ?? ''
}

function canWrite() {
  return !['viewer', 'deposit-viewer'].includes(scenario())
}

const hour = 3_600_000
const now = Date.parse('2026-09-24T09:00:00Z')
const at = (hoursAgo: number) => new Date(now - hoursAgo * hour).toISOString()
const confirm = [
  { action: 'merchant_manual_confirmation' as const, supported: true },
]

function base(
  index: number,
  overrides: Partial<VerificationItem>
): VerificationItem {
  const created = at(24 * 2 + index * 5)
  return {
    id: `embedded-${index}`,
    order_id: `embedded-order-${index}`,
    order_number: `${1138 - index}`,
    external_order_id: `55500${1138 - index}`,
    platform: 'shopify',
    customer_name: index % 3 === 1 ? 'Guest' : 'Abdelghany Hafez',
    customer_phone: index % 2 ? '+201148675077' : '+201007611456',
    // Customer history: risky across other stores, trusted, none.
    customer_history: [
      {
        confirmed: 3,
        refused: 2,
        no_reply: 2,
        other_stores: 2,
      },
      {
        confirmed: 5,
        refused: 1,
        no_reply: 0,
        other_stores: 0,
      },
      {
        confirmed: 0,
        refused: 0,
        no_reply: 0,
        other_stores: 0,
      },
    ][index % 3],
    total_price: ['2629.95', '49.95', '2679.90', '1025.00'][index % 4],
    currency: 'USD',
    status: 'confirmed',
    reason: null,
    is_test: false,
    capabilities: [],
    created_at: created,
    last_sent_at: created,
    delivered_at: created,
    read_at: created,
    confirmed_at: at(24 * 2 + index * 5 - 1),
    canceled_at: null,
    expired_at: null,
    no_reply_at: null,
    follow_up_attempts: 0,
    follow_up_sent_at: null,
    updated_at: at(24 * 2 + index * 5 - 1),
    action_reason: null,
    confirmation_source: 'customer',
    ...(index < 3
      ? {
          customer_messages: {
            count: [4, 1, 2][index],
            unread_count: [2, 0, 1][index],
            latest_received_at: at(index + 1),
          },
        }
      : {}),
    ...overrides,
  }
}

/** Customer messages for the first three rows; reading marks them read. */
const readMessages = new Set<string>()
// Replies the merchant sent from the panel, newest last.
const sentReplies = new Map<
  string,
  { id: string; body: string; received_at: string }[]
>()

function standalonePage() {
  return !window.location.pathname.endsWith('/embedded-dashboard')
}

/** `?scenario=reply-closed` puts every conversation past its 24 hours. */
function replyAvailability(index: number) {
  const open = index === 0 && scenario() !== 'reply-closed'
  return {
    window_open: open,
    window_closes_at: open ? at(-20) : at(20),
    can_send: open && canWrite(),
    cost: standalonePage()
      ? { unit: 'credit', amount: 2 }
      : { unit: 'message', amount: 1 },
  }
}
function messageHistory(id: string) {
  const index = Number(id.replace('embedded-', ''))
  const count = [4, 1, 2][index] ?? 0
  const unread = [2, 0, 1][index] ?? 0
  const bodies = [
    'السلام عليكم، هل يمكن تغيير العنوان؟',
    'العنوان الجديد: شارع التحرير، الدقي',
    'ومن فضلك التوصيل بعد الساعة 5',
    'شكرًا',
  ]
  const data = Array.from({ length: count }, (_, i) => {
    const messageId = `${id}-m${i}`
    const unreadItem = i >= count - unread && !readMessages.has(messageId)
    return {
      id: messageId,
      body: bodies[i % bodies.length],
      received_at: at(index + 1 + (count - 1 - i) * 13),
      merchant_read_at: unreadItem ? null : at(index + 1),
    }
  })
  const replies = (sentReplies.get(id) ?? []).map((reply) => ({
    ...reply,
    direction: 'out' as const,
    merchant_read_at: null,
    status: 'delivered',
  }))
  const thread = [
    ...data.map((message) => ({ ...message, direction: 'in' as const })),
    ...(index === 0
      ? [
          {
            id: `${id}-r0`,
            direction: 'out' as const,
            body: 'أكيد، تم تعديل العنوان.',
            received_at: at(index + 1 + 12),
            merchant_read_at: null,
            status: 'read',
          },
        ]
      : []),
    ...replies,
  ]
    .sort((a, b) => a.received_at.localeCompare(b.received_at))
    .reverse()
  return {
    data: thread,
    unread_count: data.filter((m) => !m.merchant_read_at).length,
    next_cursor: null,
    reply: {
      phone: '+201007611456',
      language: 'ar',
      shared: true,
      ...replyAvailability(index),
    },
  }
}

function changeRequest(
  id: string,
  overrides: Partial<ChangeRequestSummary> = {}
): ChangeRequestSummary {
  return {
    id,
    opened_at: at(2),
    confirmation_cycle: 1,
    acknowledgment: { status: 'done', reason: null },
    reconfirmation: { state: null, scheduled_for: null, last_error: null },
    ...overrides,
  }
}

const riskyHistory = { confirmed: 1, refused: 2, no_reply: 1, other_stores: 0 }

/** The `risky` scenario's two orders: one not sent yet, one held. */
function riskyRows(): VerificationItem[] {
  const unsent = {
    last_sent_at: null,
    delivered_at: null,
    read_at: null,
    confirmed_at: null,
    customer_messages: undefined,
    customer_history: riskyHistory,
    currency: 'EGP',
  }
  return [
    base(40, {
      ...unsent,
      id: 'risky-pending',
      order_number: '1201',
      customer_name: 'Hany Samir',
      customer_phone: '+201023337788',
      total_price: '1450.00',
      status: 'pending',
      created_at: at(0.2),
      updated_at: at(0.2),
      capabilities: [
        { action: 'hold_unsent_order', supported: true },
        { action: 'request_deposit', supported: true },
      ],
    }),
    base(41, {
      ...unsent,
      id: 'risky-held',
      order_number: '1200',
      customer_name: 'Omar Khaled',
      customer_phone: '+201099998877',
      total_price: '2100.00',
      status: 'on_hold',
      created_at: at(0.5),
      updated_at: at(0.5),
      action_reason: 'risky_customer',
      capabilities: [
        { action: 'send_held_duplicate', supported: true },
        { action: 'request_deposit', supported: true },
        { action: 'merchant_no_reply_cancellation', supported: true },
      ],
    }),
  ]
}

/** Hold, Ask for deposit, Send and Cancel on the `risky` scenario's rows. */
function riskyAction(method: string, pathname: string): unknown {
  if (method !== 'POST') return undefined
  const match =
    /^\/api\/verifications\/(risky-[^/]+)\/(hold|hold\/release|deposit\/request|cancel)$/.exec(
      pathname
    )
  if (!match) return undefined
  const [, id, action] = match
  const stamp = new Date(now).toISOString()
  rows = rows.map((current) => {
    if (current.id !== id) return current
    const row = { ...current, updated_at: stamp }
    if (action === 'hold')
      return {
        ...row,
        status: 'on_hold',
        action_reason: 'risky_customer',
        capabilities: [
          { action: 'send_held_duplicate', supported: true },
          { action: 'request_deposit', supported: true },
          { action: 'merchant_no_reply_cancellation', supported: true },
        ],
      }
    if (action === 'cancel')
      return {
        ...row,
        status: 'canceled',
        canceled_at: stamp,
        cancellation_source: 'merchant_risky_customer',
        action_reason: null,
        capabilities: [],
      }
    const sent = row.status === 'on_hold'
    return {
      ...row,
      status: sent ? 'sent' : row.status,
      last_sent_at: sent ? stamp : row.last_sent_at,
      action_reason: null,
      deposit_requested: action === 'deposit/request' ? true : undefined,
      capabilities: [],
    }
  })
  return { success: true, verificationId: id }
}

function buildRows(): VerificationItem[] {
  const rows: VerificationItem[] = [
    base(0, {
      status: 'read',
      confirmed_at: null,
      follow_up_sent_at: at(30),
      follow_up_attempts: 1,
      action_reason: 'no_reply_after_follow_up',
      capabilities: confirm,
      updated_at: at(40),
    }),
    base(1, {}),
    base(2, {
      follow_up_sent_at: at(55),
      confirmed_at: at(50),
    }),
    base(3, {
      status: 'canceled',
      confirmed_at: null,
      canceled_at: at(60),
      cancellation_source: 'customer',
      canceled_in_store: true,
    }),
    base(4, {
      follow_up_sent_at: at(70),
      confirmed_at: at(66),
    }),
    base(5, {
      status: 'canceled',
      confirmed_at: null,
      canceled_at: at(72),
      cancellation_source: 'customer',
      canceled_in_store: true,
    }),
  ]
  for (let index = 6; index < 28; index++) {
    rows.push(
      index === 9
        ? base(index, {
            order_number: '1129',
            customer_name: 'محمد علي',
            status: 'read',
            confirmed_at: null,
            action_reason: 'read_no_reply',
            capabilities: confirm,
          })
        : index === 7
          ? base(index, {
              order_number: '1131',
              customer_name: 'Mona Adel',
              status: 'read',
              confirmed_at: null,
              action_reason: 'change_requested',
              capabilities: confirm,
              change_request: changeRequest('cr-7', {
                merchant_email: { status: 'failed', reason: 'no_recipient' },
              }),
              shipping_address: '12 Nile Street, Dokki',
              shipping_region: 'Giza',
            })
          : index === 8
            ? base(index, {
                order_number: '1130',
                customer_name: 'Karim Fathy',
                status: 'delivered',
                confirmed_at: null,
                read_at: null,
                action_reason: 'change_requested',
                capabilities: confirm,
                change_request: changeRequest('cr-8', {
                  opened_at: at(5),
                  acknowledgment: {
                    status: 'skipped',
                    reason: 'skipped_no_allowance',
                  },
                  reconfirmation: {
                    state: 'failed',
                    scheduled_for: null,
                    last_error: 'no_allowance',
                  },
                }),
              })
            : index === 10
              ? base(index, {
                  order_number: '1128',
                  customer_name: 'Sara Nabil',
                  customer_phone: null,
                  status: 'read',
                  confirmed_at: null,
                  action_reason: 'change_requested',
                  capabilities: confirm,
                  change_request: changeRequest('cr-10', {
                    opened_at: at(20),
                    reconfirmation: {
                      state: 'scheduled',
                      scheduled_for: '2026-09-25T07:00:00Z',
                      last_error: null,
                    },
                  }),
                })
              : index === 11
                ? base(index, {
                    order_number: '1127',
                    customer_name: 'سارة أحمد',
                    status: 'failed',
                    confirmed_at: null,
                    delivered_at: null,
                    read_at: null,
                    reason: 'provider_delivery_failed',
                    failure_code: '131026',
                    action_reason: 'delivery_failed',
                    capabilities: confirm,
                  })
                : index % 6 === 0
                  ? base(index, {
                      status: 'canceled',
                      confirmed_at: null,
                      canceled_at: at(90 + index),
                      cancellation_source: 'customer',
                    })
                  : base(index, {})
    )
  }
  return rows
}

let rows = buildRows()
let loadedScenario = ''
const requests: string[] = []
const DEPOSIT_VERIFICATION_ID = 'embedded-0'
const DEPOSIT_PATH = `/api/verifications/${DEPOSIT_VERIFICATION_ID}/deposit`
const RECEIPT_ID = 'fixture-receipt'
const DEPOSIT_SYNC_MS = 6_000
let deposit: DepositDetail | null = null
let syncCompletesAt: number | null = null

function updateDeposit(detail: DepositDetail) {
  deposit = detail
  const { receipt, ...summary } = detail
  const confirmed = detail.handoffState === 'ready'
  rows[0] = base(0, {
    customer_name: 'Mona Salem',
    currency: 'EGP',
    total_price: '5047.00',
    status: confirmed ? 'confirmed' : 'awaiting_deposit',
    confirmed_at: confirmed ? at(0) : null,
    deposit: summary,
    action_reason:
      receipt && detail.state === 'receipt_received'
        ? 'deposit_receipt_review'
        : null,
  })
}

function settleDeposit() {
  if (!deposit || syncCompletesAt === null || Date.now() < syncCompletesAt)
    return
  syncCompletesAt = null
  updateDeposit({
    ...deposit,
    revision: deposit.revision + 1,
    codToCollectMinor: 494_700,
    handoffState: 'ready',
    syncState: 'synced',
  })
}

function syntheticReceiptUrl() {
  const canvas = document.createElement('canvas')
  canvas.width = 440
  canvas.height = 320
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fafaf7'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#202630'
  context.font = '20px sans-serif'
  context.fillText('Transfer receipt', 32, 54)
  context.font = 'bold 32px sans-serif'
  context.fillText('EGP 100.00', 32, 113)
  context.font = '16px sans-serif'
  context.fillText('Reference: TEST-1138', 32, 162)
  context.fillText('Synthetic test receipt', 32, 262)
  return canvas.toDataURL('image/png')
}

function decideFixtureDeposit(detail: DepositDetail, body: unknown) {
  if (!canWrite())
    throw new ApiError('View only', 403, 'VERIFICATION_ROLE_REQUIRED')
  const { action, expectedRevision } = (body ?? {}) as {
    action?: string
    expectedRevision?: number
  }
  if (
    expectedRevision !== detail.revision ||
    detail.state !== 'receipt_received' ||
    (action !== 'received' && action !== 'reject')
  )
    throw new ApiError('Deposit changed', 409, 'DEPOSIT_STATE_CONFLICT')

  if (action === 'received') syncCompletesAt = Date.now() + DEPOSIT_SYNC_MS
  updateDeposit({
    ...detail,
    state: action === 'received' ? 'received' : 'receipt_rejected',
    revision: detail.revision + 1,
    receivedAmountMinor:
      action === 'received' ? detail.requestedAmountMinor : null,
    handoffState: action === 'received' ? 'pending' : null,
    syncState: 'pending',
    allowedActions: [],
  })
  return deposit
}

function ensureScenario() {
  const selected = scenario()
  const key = `${selected}|${extraParam()}`
  if (loadedScenario === key) return
  loadedScenario = key
  rows =
    selected === 'empty'
      ? []
      : selected === 'risky'
        ? [...riskyRows(), ...buildRows()]
        : buildRows()
  extraState = initialExtraMessages()
  deposit = null
  syncCompletesAt = null
  if (selected !== 'deposit' && selected !== 'deposit-viewer') return

  updateDeposit({
    id: 'fixture-deposit',
    state: 'receipt_received',
    revision: 3,
    requestFailure: null,
    requestedAmountMinor: 10_000,
    receivedAmountMinor: null,
    currency: 'EGP',
    codToCollectMinor: null,
    orderTotalMinor: 504_700,
    handoffState: null,
    syncState: null,
    hasReceipt: true,
    receiptState: 'saved',
    dueAt: null,
    overdueAt: null,
    replyOutcome: null,
    allowedActions: canWrite() ? ['received', 'reject'] : [],
    receipt: {
      id: RECEIPT_ID,
      state: 'saved',
      contentType: 'image/png',
      expiresAt: null,
      failureCode: null,
      receivedAt: at(1),
    },
  })
}

function extraParam() {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('extra') ?? ''
}

const EXTRA_ON = {
  enabled: true,
  capMicros: 25_000_000,
  consentedRateMicros: 25_000,
}
const USED_UP = { allowanceUsed: 1000 }

function initialExtraMessages(): ExtraMessagesView {
  switch (extraParam()) {
    case 'offer':
      return extraMessagesView({}, { allowanceUsed: 850 })
    case 'off':
      return extraMessagesView(
        { heldOrders: 12, promptDismissedAt: '2026-12-05T10:00:00.000Z' },
        USED_UP
      )
    case 'on':
      return extraMessagesView(EXTRA_ON, {
        ...USED_UP,
        count: 120,
        micros: 3_000_000,
      })
    case 'near':
      return extraMessagesView(EXTRA_ON, {
        ...USED_UP,
        count: 900,
        micros: 22_500_000,
      })
    case 'cap':
      return extraMessagesView(
        { ...EXTRA_ON, heldOrders: 3 },
        { ...USED_UP, count: 1000, micros: 25_000_000 }
      )
    case 'rate':
      return extraMessagesView(
        { ...EXTRA_ON, consentedRateMicros: 20_000, needsConsent: true },
        USED_UP
      )
    case 'trial':
      return extraMessagesView({
        ...EXTRA_ON,
        inTrial: true,
        trialEndsAt: '2026-12-20T00:00:00.000Z',
      })
    default:
      return extraMessagesView({ offered: false, rateMicros: null })
  }
}

let extraState = initialExtraMessages()

function updateExtraMessages(
  method: 'PUT' | 'POST',
  body: unknown
): ExtraMessagesView {
  if (method === 'POST')
    extraState = { ...extraState, promptDismissedAt: new Date().toISOString() }
  else {
    const request = body as { enabled: boolean; capMicros?: number }
    extraState = request.enabled
      ? {
          ...extraState,
          enabled: true,
          capMicros: request.capMicros ?? null,
          consentedRateMicros: extraState.rateMicros,
          needsConsent: false,
        }
      : { ...extraState, enabled: false }
  }
  return extraState
}

/** The paid plan a blocked scenario runs out on. */
function blockedPlan(): 'basic' | 'pro' | 'business' | null {
  if (extraParam()) return 'pro'
  if (scenario() === 'blocked-basic') return 'basic'
  if (scenario() === 'blocked-scale') return 'business'
  return null
}

function capacity(): CapacitySummary | null {
  const plan = blockedPlan()
  if (!plan || extraParam()) return null
  return {
    blocked_count: 1,
    mode: 'plan',
    remaining: 0,
    action: plan === 'business' ? 'wait_reset' : 'upgrade',
    renew_plan_id: plan,
    reset_at: '2026-10-21T00:00:00Z',
  }
}

// A Starter claimed before the allowance change keeps its 60 + 200.
const STARTER_LIMIT = 60
const PLANS = [
  ['starter', 'Akeed Starter', 0, STARTER_LIMIT, 200],
  ['basic', 'Akeed Basic', 9.99, 400, 2000],
  ['pro', 'Akeed Pro', 22.99, 1000, 5000],
  ['business', 'Akeed Scale', 49.99, 2500, 20000],
] as const

function shopifyPlans() {
  return {
    billingManagement: { mode: 'shopify', canManageBilling: true },
    plans: PLANS.map(
      ([
        id,
        name,
        amount,
        includedVerifications,
        ownNumberIncludedVerifications,
      ]) => ({
        id,
        name,
        amount,
        currencyCode: 'USD',
        includedVerifications,
        ownNumberIncludedVerifications,
        ...(id === 'basic' ? { allowanceVariesByCountry: true } : {}),
      })
    ),
    isFreePlanClaimed:
      new URLSearchParams(window.location.search).get('free') !== 'available',
    currentPlanId: blockedPlan() ?? 'starter',
    ...(extraParam() ? { billingCheckoutMode: 'hosted' } : {}),
  }
}

function countOf(filter: (row: VerificationItem) => boolean) {
  return rows.filter(filter).length
}

function overview(): DashboardOverview {
  const empty = scenario() === 'empty'
  const confirmed = countOf((row) => row.status === 'confirmed')
  const canceled = countOf((row) => row.status === 'canceled')
  const needsAction = rows.filter((row) => row.action_reason)
  const sent = empty ? 0 : 28
  const pct = (value: number) =>
    sent ? Number(((value / sent) * 100).toFixed(1)) : null
  const extraPlan = Boolean(extraParam())
  const planLimit = extraPlan ? 1000 : STARTER_LIMIT
  const used = extraPlan
    ? (extraState.period?.allowanceUsed ?? 0)
    : scenario() === 'limit'
      ? STARTER_LIMIT
      : scenario() === 'quiet'
        ? 12
        : 54
  return {
    date_range: 'last_30_days',
    reporting_timezone: 'Africa/Cairo',
    source: {
      status: 'connected',
      integration_id: 'embedded-source',
      platform_type: 'shopify',
    },
    settings: {
      auto_verify_enabled: true,
      follow_up_enabled: true,
      follow_up_delay_minutes: 360,
      quiet_hours_enabled: true,
      quiet_hours_start: '21:00',
      quiet_hours_end: '09:00',
    },
    usage: {
      used,
      limit: planLimit,
      percent: Math.round((used / planLimit) * 100),
      state:
        used >= planLimit
          ? 'exhausted'
          : used >= planLimit * 0.8
            ? 'warning'
            : 'ok',
    },
    kpis: {
      confirmed: {
        count: confirmed,
        value: confirmed ? [{ currency: 'USD', amount: '28450.35' }] : [],
      },
      canceled_before_shipping: { count: canceled },
      confirmation_rate: {
        rate: pct(confirmed),
        confirmed,
        sent,
      },
    },
    funnel: {
      sent: { count: sent, percent_of_sent: pct(sent) },
      delivered: { count: empty ? 0 : 27, percent_of_sent: pct(27) },
      read: { count: empty ? 0 : 25, percent_of_sent: pct(25) },
      replied: {
        count: confirmed + canceled,
        percent_of_sent: pct(confirmed + canceled),
      },
      confirmed,
      customer_canceled: canceled,
      no_reply_yet: sent - confirmed - canceled,
    },
    needs_action: {
      count: needsAction.length,
      items: needsAction.map((row) => ({
        verification_id: row.id,
        order_id: row.order_id,
        external_order_id: row.external_order_id ?? null,
        platform: row.platform ?? null,
        order_number: row.order_number,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        total_price: row.total_price,
        currency: row.currency,
        reason: {
          type: row.action_reason!,
          since:
            row.action_reason === 'change_requested'
              ? (row.change_request?.opened_at ?? null)
              : row.action_reason === 'read_no_reply'
                ? at(14)
                : row.last_sent_at,
          hours: row.action_reason === 'read_no_reply' ? 14 : null,
          failure_code: row.failure_code ?? null,
        },
        capabilities: row.capabilities ?? [],
        change_request: row.change_request ?? null,
      })),
    },
    savings: savings(canceled),
    permissions: {
      can_confirm_orders: canWrite(),
      can_edit_settings: canWrite(),
    },
    capacity: capacity(),
  }
}

/** The merchant's own cost, once saved on the card. */
let refusedOrderCost: { amount: number; currency: string } | null = null

/**
 * Money saved: an EGP estimate by default, `?scenario=no-default-cost` for a
 * currency with no default (USD) and `empty` for zero orders.
 */
function savings(canceled: number): DashboardOverview['savings'] {
  const currency = scenario() === 'no-default-cost' ? 'USD' : 'EGP'
  const cost = refusedOrderCost
    ? { ...refusedOrderCost, source: 'merchant' as const }
    : currency === 'EGP'
      ? { amount: 80, currency, source: 'default' as const }
      : null
  return {
    orders: canceled,
    cost,
    amount: cost ? canceled * cost.amount : null,
    currency: cost?.currency ?? currency,
  }
}

function matchesTab(row: VerificationItem, tab: string | null) {
  switch (tab) {
    case 'needs_action':
      return Boolean(row.action_reason)
    case 'change_requested':
      return Boolean(row.change_request)
    case 'confirmed':
    case 'canceled':
    case 'failed':
      return row.status === tab
    default:
      return true
  }
}

function list(url: URL) {
  const tab = url.searchParams.get('tab')
  const digits = (url.searchParams.get('q') ?? '').replace(/\D/g, '')
  const limit = Number(url.searchParams.get('limit') ?? 20)
  const offset = Number(url.searchParams.get('cursor') ?? 0)
  const matching = rows.filter(
    (row) =>
      matchesTab(row, tab) &&
      (!digits ||
        (row.order_number ?? '').startsWith(digits) ||
        (row.customer_phone ?? '').replace(/\D/g, '').includes(digits))
  )
  const writable = canWrite()
  return {
    data: matching.slice(offset, offset + limit),
    next_cursor:
      offset + limit < matching.length ? String(offset + limit) : null,
    total_count: matching.length,
    page_context: {
      source: {
        status: 'connected',
        integration_id: 'embedded-source',
        platform_type: 'shopify',
      },
      reporting_timezone: 'Africa/Cairo',
      automation: {
        is_auto_verify_enabled: true,
        follow_up_enabled: true,
        quiet_hours_enabled: true,
      },
      permissions: {
        can_send_test_verification: writable,
        can_cancel_orders: writable,
        can_create_manual_order: writable,
        can_retry_verifications: writable,
      },
      tab_counts: {
        all: rows.length,
        needs_action: countOf((row) => Boolean(row.action_reason)),
        change_requested: countOf((row) => Boolean(row.change_request)),
        confirmed: countOf((row) => row.status === 'confirmed'),
        canceled: countOf((row) => row.status === 'canceled'),
        failed: countOf((row) => row.status === 'failed'),
      },
      capacity: capacity(),
    },
  }
}

const onboardingState = {
  state: {
    isAutoVerifyEnabled: true,
    quietHoursEnabled: true,
    quietHoursStart: '21:00',
    quietHoursEnd: '09:00',
    billingPlanId: 'starter',
    activation: {
      setupCompletedAt: at(400),
      testSentAt: at(399),
      testConfirmedAt: at(398),
      testSkippedAt: null,
      firstRealConfirmedAt: at(300),
      isLive: true,
      needsPlan: false,
    },
    usage: { used: 54, limit: STARTER_LIMIT, remaining: STARTER_LIMIT - 54 },
  },
}

export async function embeddedDashboardRequest<T>(
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: unknown
): Promise<T> {
  ensureScenario()
  requests.push(
    `${method} ${path}${body === undefined ? '' : ` ${JSON.stringify(body)}`}`
  )
  await new Promise((resolve) => setTimeout(resolve, 250))
  settleDeposit()
  const url = new URL(path, 'http://fixture.local')
  if (scenario() === 'error' && url.pathname !== '/api/onboarding/state')
    throw new Error('Synthetic read failure')
  if (method === 'GET' && url.pathname === '/api/onboarding/state')
    return (
      extraParam()
        ? {
            state: {
              ...onboardingState.state,
              billingPlanId: 'pro',
              billingCheckoutMode: 'hosted',
              permissions: {
                canUpdateConfiguration: canWrite(),
                canCompleteOnboarding: true,
              },
              sendingAvailability: {
                available: true,
                reason: null,
                billingStatus: 'active',
                planState: 'active',
                currentPlanId: 'pro',
                lastPlanId: 'pro',
                lastPlanName: 'Akeed Pro',
                cancelledAt: null,
                paidThroughAt: null,
                missedOrders: null,
              },
              usage: {
                used: extraState.period?.allowanceUsed ?? 0,
                limit: 1000,
                remaining: Math.max(
                  0,
                  1000 - (extraState.period?.allowanceUsed ?? 0)
                ),
              },
            },
          }
        : onboardingState
    ) as T
  if (method === 'GET' && url.pathname === '/api/onboarding/extra-messages')
    return { extraMessages: extraState } as T
  if (
    (method === 'PUT' && url.pathname === '/api/onboarding/extra-messages') ||
    (method === 'POST' &&
      url.pathname === '/api/onboarding/extra-messages/dismiss')
  )
    return {
      extraMessages: updateExtraMessages(method, body),
    } as T
  if (method === 'PUT' && url.pathname === '/api/savings/refused-order-cost') {
    refusedOrderCost = body as { amount: number; currency: string }
    return { cost: { ...refusedOrderCost, source: 'merchant' } } as T
  }
  if (method === 'GET' && url.pathname === '/api/verifications/overview')
    return { overview: overview() } as T
  if (method === 'GET' && url.pathname === '/api/verifications')
    return list(url) as T
  if (
    method === 'GET' &&
    url.pathname === '/api/verifications/customer-messages/summary'
  )
    return {
      unread_count: ['embedded-0', 'embedded-2'].reduce(
        (sum, id) => sum + messageHistory(id).unread_count,
        0
      ),
      latest_received_at: at(1),
    } as T
  const messages =
    /^\/api\/verifications\/([^/]+)\/customer-messages(\/read)?$/.exec(
      url.pathname
    )
  if (messages && method === 'GET' && !messages[2])
    return messageHistory(messages[1]) as T
  const replyPost =
    /^\/api\/verifications\/([^/]+)\/customer-messages\/replies$/.exec(
      url.pathname
    )
  if (replyPost && method === 'POST') {
    const text = (body as { body: string }).body
    if (text.includes('fail')) throw new Error('Synthetic send failure')
    const list = sentReplies.get(replyPost[1]) ?? []
    list.push({
      id: `${replyPost[1]}-sent${list.length}`,
      body: text,
      received_at: new Date(now).toISOString(),
    })
    sentReplies.set(replyPost[1], list)
    return { ...list.at(-1), direction: 'out', status: 'sent' } as T
  }
  if (messages && method === 'POST' && messages[2]) {
    for (const id of (body as { message_ids: string[] }).message_ids)
      readMessages.add(id)
    return {} as T
  }
  if (method === 'GET' && url.pathname === '/api/onboarding/billing/plans')
    return shopifyPlans() as T
  if (method === 'GET' && url.pathname === '/api/whatsapp-sender')
    return { available: true } as T
  if (method === 'GET' && url.pathname === '/api/whatsapp-sender/connection')
    return { connection: null } as T
  // Stays on the page; the request log shows the plan and `renew` flag.
  if (method === 'POST' && url.pathname === '/api/onboarding/billing')
    return { confirmationUrl: '#shopify-approval' } as T
  if (deposit) {
    if (method === 'GET' && url.pathname === DEPOSIT_PATH) return deposit as T
    if (
      method === 'GET' &&
      url.pathname === `${DEPOSIT_PATH}/receipts/${RECEIPT_ID}`
    )
      return { url: syntheticReceiptUrl(), expiresIn: 60 } as T
    if (method === 'POST' && url.pathname === `${DEPOSIT_PATH}/actions`)
      return decideFixtureDeposit(deposit, body) as T
  }
  const change =
    /^\/api\/verifications\/([^/]+)\/change-request(?:\/(confirm|cancel|resend))?$/.exec(
      url.pathname
    )
  if (change)
    return changeRequestAction(
      method === 'GET' ? 'GET' : 'POST',
      change[1],
      change[2]
    ) as T
  const risky = riskyAction(method, url.pathname)
  if (
    method === 'GET' &&
    url.pathname === '/api/verifications/progress' &&
    url.searchParams.get('kind') === 'row'
  ) {
    const ids = (url.searchParams.get('ids') ?? '').split(',')
    return { data: rows.filter((row) => ids.includes(row.id)) } as T
  }
  if (risky) return risky as T
  const confirmMatch = /^\/api\/verifications\/([^/]+)\/confirm$/.exec(
    url.pathname
  )
  if (method === 'POST' && confirmMatch) {
    rows = rows.map((row) =>
      row.id === confirmMatch[1]
        ? {
            ...row,
            status: 'confirmed',
            confirmed_at: new Date(now).toISOString(),
            updated_at: new Date(now).toISOString(),
            confirmation_source: 'merchant_manual',
            action_reason: null,
          }
        : row
    )
    return {
      success: true,
      verificationId: confirmMatch[1],
      status: 'confirmed',
    } as T
  }
  throw new Error(`Unexpected embedded fixture ${method}: ${path}`)
}

/** Outcomes a settled request answers with, for the stale-page read. */
const resolutions = new Map<string, string>()

function changeRequestAction(
  method: 'GET' | 'POST',
  verificationId: string,
  action: string | undefined
) {
  const row = rows.find((candidate) => candidate.id === verificationId)
  if (method === 'GET') {
    const id = row?.change_request?.id ?? `cr-${verificationId.split('-')[1]}`
    return {
      change_request: {
        id,
        status: resolutions.has(verificationId) ? 'resolved' : 'open',
        resolution: resolutions.get(verificationId) ?? null,
      },
    }
  }
  if (!row?.change_request || scenario() === 'race') {
    resolutions.set(verificationId, 'customer_confirmed')
    rows = rows.map((candidate) =>
      candidate.id === verificationId
        ? {
            ...candidate,
            status: 'confirmed',
            confirmation_source: 'customer',
            action_reason: null,
            change_request: null,
          }
        : candidate
    )
    throw new ApiError(
      'This change request was already resolved.',
      409,
      'CHANGE_REQUEST_ALREADY_RESOLVED'
    )
  }
  const stamp = new Date(now).toISOString()
  if (action === 'resend') {
    rows = rows.map((candidate) =>
      candidate.id === verificationId && candidate.change_request
        ? {
            ...candidate,
            change_request: {
              ...candidate.change_request,
              reconfirmation: {
                state: 'requested',
                scheduled_for: null,
                last_error: null,
              },
            },
          }
        : candidate
    )
    return { reconfirmation: { state: 'requested' } }
  }
  const status = action === 'cancel' ? 'canceled' : 'confirmed'
  resolutions.set(
    verificationId,
    status === 'confirmed' ? 'merchant_confirmed' : 'merchant_canceled'
  )
  rows = rows.map((candidate) =>
    candidate.id === verificationId
      ? {
          ...candidate,
          status,
          ...(status === 'confirmed'
            ? { confirmed_at: stamp, confirmation_source: 'merchant_manual' }
            : {
                canceled_at: stamp,
                cancellation_source: 'merchant_change_request',
              }),
          updated_at: stamp,
          action_reason: null,
          change_request: null,
        }
      : candidate
  )
  return {
    success: true,
    verificationId,
    status,
    changeRequestId: row.change_request.id,
  }
}

export function embeddedDashboardRequests() {
  return [...requests]
}
