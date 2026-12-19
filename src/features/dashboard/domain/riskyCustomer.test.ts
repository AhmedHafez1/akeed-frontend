import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/lib/http'
import { riskyActionErrorKey } from '../api/verificationMutations'
import type {
  NeedsActionItem,
  VerificationItem,
  VerificationRowAction,
} from '../model/dashboard.model'
import { planConfirmationRowActions } from './confirmationRowActions'
import { resolveRowStatus } from './confirmationRowStatus'
import { needsActionRowModel } from './needsActionRow'

function capabilities(...actions: VerificationRowAction[]) {
  return actions.map((action) => ({ action, supported: true }))
}

function row(overrides: Partial<VerificationItem>): VerificationItem {
  return {
    id: 'v1',
    status: 'pending',
    is_test: false,
    action_reason: null,
    capabilities: [],
    ...overrides,
  } as VerificationItem
}

function item(overrides: Partial<NeedsActionItem> = {}): NeedsActionItem {
  return {
    verification_id: 'v-1',
    order_id: 'order-uuid-1234',
    external_order_id: null,
    platform: 'shopify',
    order_number: '1053',
    customer_name: 'Hany',
    customer_phone: '+201023337788',
    total_price: '1450',
    currency: 'EGP',
    reason: {
      type: 'risky_customer',
      since: null,
      hours: null,
      failure_code: null,
    },
    capabilities: capabilities(
      'send_held_duplicate',
      'request_deposit',
      'merchant_no_reply_cancellation'
    ),
    ...overrides,
  } as NeedsActionItem
}

const owner = { canWrite: true, canRetry: true }
const viewer = { canWrite: false, canRetry: false }

describe('Risky customer row actions', () => {
  it('offers Hold and Ask for deposit on an unsent order the server allows', () => {
    const plan = planConfirmationRowActions(
      row({
        capabilities: capabilities('hold_unsent_order', 'request_deposit'),
      }),
      owner
    )
    expect(plan.canHold).toBe(true)
    expect(plan.canRequestDeposit).toBe(true)
  })

  it('offers neither without the server capability (a sent order, or no deposits)', () => {
    const plan = planConfirmationRowActions(row({}), owner)
    expect(plan.canHold).toBe(false)
    expect(plan.canRequestDeposit).toBe(false)
  })

  it('leaves a viewer neither', () => {
    const plan = planConfirmationRowActions(
      row({
        capabilities: capabilities('hold_unsent_order', 'request_deposit'),
      }),
      viewer
    )
    expect(plan.canHold).toBe(false)
    expect(plan.canRequestDeposit).toBe(false)
  })

  it('offers no chat on a Risky hold: nothing was sent', () => {
    const plan = planConfirmationRowActions(
      row({
        status: 'on_hold',
        action_reason: 'risky_customer',
        capabilities: capabilities('send_held_duplicate'),
      }),
      owner
    )
    expect(plan.primary).toBeNull()
    expect(plan.canSendHeld).toBe(true)
  })
})

describe('Risky customer status', () => {
  it('reads a Risky hold as "Risky customer", not a possible duplicate', () => {
    expect(
      resolveRowStatus(
        row({ status: 'on_hold', action_reason: 'risky_customer' })
      )
    ).toMatchObject({
      badge: 'riskyCustomer',
      kind: 'needsAction',
      sub: 'sub.riskyCustomer',
    })
    expect(resolveRowStatus(row({ status: 'on_hold' })).badge).toBe(
      'possibleDuplicate'
    )
  })

  it('says a merchant canceled it as a Risky customer, not the customer', () => {
    expect(
      resolveRowStatus(
        row({
          status: 'canceled',
          cancellation_source: 'merchant_risky_customer',
        } as Partial<VerificationItem>)
      ).sub
    ).toBe('sub.canceledRiskyCustomer')
  })
})

describe('Risky customer in Needs action', () => {
  it('offers Send, Ask for deposit and Cancel, with no chat', () => {
    const model = needsActionRowModel(item(), {
      fallbackPrefix: 'Order',
      canAct: true,
    })
    expect(model.status).toEqual({
      kind: 'needsAction',
      badge: 'riskyCustomer',
    })
    expect(model.chatUrl).toBeNull()
    expect(model.confirmable).toBe(false)
    expect(model.cancelable).toBe(true)
    expect(model.duplicate).toEqual({
      earlierLabel: null,
      earlier: null,
      canSend: true,
      canRequestDeposit: true,
    })
  })

  it('hides Ask for deposit where the store has no deposits', () => {
    const model = needsActionRowModel(
      item({ capabilities: capabilities('send_held_duplicate') }),
      { fallbackPrefix: 'Order', canAct: true }
    )
    expect(model.duplicate?.canRequestDeposit).toBe(false)
  })

  it('leaves a viewer no actions', () => {
    const model = needsActionRowModel(item(), {
      fallbackPrefix: 'Order',
      canAct: false,
    })
    expect(model.duplicate).toMatchObject({
      canSend: false,
      canRequestDeposit: false,
    })
    expect(model.cancelable).toBe(false)
  })
})

describe('riskyActionErrorKey', () => {
  it.each([
    ['VERIFICATION_NOT_HOLDABLE', 'alreadySent'],
    ['VERIFICATION_ALREADY_SENT', 'alreadySent'],
    ['DEPOSIT_REQUEST_UNAVAILABLE', 'depositUnavailable'],
    ['VERIFICATION_HOLD_RELEASE_FAILED', 'tryAgain'],
  ])('maps %s to %s', (code, key) => {
    expect(riskyActionErrorKey(new ApiError('refused', 409, code))).toBe(key)
  })

  it('reads a 403 as read-only and anything else as generic', () => {
    expect(
      riskyActionErrorKey(new ApiError('no', 403, 'VERIFICATION_ROLE_REQUIRED'))
    ).toBe('readOnly')
    expect(riskyActionErrorKey(new Error('boom'))).toBe('generic')
  })
})
