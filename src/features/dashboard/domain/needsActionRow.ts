import { depositStatusKind, type DepositStatusKind } from '@/features/deposits'
import { formatOrderNumber, whatsAppChatUrl } from '../lib/orderDisplay'
import type {
  DuplicateOfSummary,
  NeedsActionItem,
} from '../model/dashboard.model'
import { customerContact, type CustomerContact } from '../lib/customerContact'
import { canCancelNeedsActionItem } from './cancellation'
import { isAckMissing } from './changeRequestView'
import { shippingRequestKind } from './shippingStatus'
import { hasCapability } from './verificationLifecycle'

/**
 * What a dashboard "needs your action" row shows and offers, derived once for
 * both modes: the order label, the status it wears (the confirmations table's
 * words: "No reply" or "Failed to send") and which actions exist.
 */
/** Orders the dashboard card lists at most; "All orders" holds the rest. */
export const NEEDS_ACTION_CARD_LIMIT = 3

export interface NeedsActionRowModel {
  orderLabel: string
  /** Keys under `dashboard.confirmations.status`, as the table uses them. */
  status: {
    kind: 'needsAction' | 'failed' | 'noWhatsApp'
    badge:
      | 'noReply'
      | 'failed'
      | 'noWhatsApp'
      | 'changeRequested'
      | 'reschedule'
      | 'changeAddress'
      | 'possibleDuplicate'
      | 'riskyCustomer'
      | `deposit.${DepositStatusKind}`
    /** The Polaris tone when it differs from the kind's. */
    embeddedTone?: 'attention' | 'warning' | 'critical'
  }
  /**
   * Set for a deposit reason: the merchant decides in the order's details,
   * never with the plain confirm and cancel actions.
   */
  deposit: { kind: DepositStatusKind } | null
  /** Null when the message never arrived: there is no chat to continue. */
  chatUrl: string | null
  confirmable: boolean
  cancelable: boolean
  /**
   * Set when the customer asked for a change: the row is handled from the
   * order's details (three outcomes there), never with the plain confirm and
   * cancel actions, and it must not ship meanwhile.
   */
  changeRequest: {
    /** The customer was not told the request arrived. */
    ackMissing: boolean
    /** WhatsApp, call and copy, or null without a usable number. */
    contact: CustomerContact | null
  } | null
  /**
   * Set for a delivery request or an unreached customer after shipping: the
   * merchant contacts the customer, then marks it done.
   */
  shipping: {
    /** False for a viewer: "Mark done" is not offered. */
    canResolve: boolean
    /** WhatsApp, call and copy, or null without a usable number. */
    contact: CustomerContact | null
  } | null
  /**
   * Set for a held order (a possible duplicate or a Risky customer): nothing
   * was sent. The merchant sends the confirmation, asks for a deposit or
   * cancels the order.
   */
  duplicate: {
    /** The earlier order as the row shows it ("#1041"); null for a Risky hold. */
    earlierLabel: string | null
    earlier: DuplicateOfSummary | null
    /** False for a viewer, or when the server no longer offers it. */
    canSend: boolean
    /** Only where the store can take deposits and none was asked yet. */
    canRequestDeposit: boolean
  } | null
}

export function needsActionRowModel(
  item: NeedsActionItem,
  { fallbackPrefix, canAct }: { fallbackPrefix: string; canAct: boolean }
): NeedsActionRowModel {
  const failed =
    item.reason.type === 'delivery_failed' || item.reason.type === 'send_failed'
  const noWhatsApp = item.reason.type === 'no_whatsapp'
  const orderLabel =
    formatOrderNumber(item.order_number) ??
    `${fallbackPrefix} ${item.order_id.slice(0, 8)}`
  const depositKind = depositStatusKind({
    status: 'awaiting_deposit',
    action_reason: item.reason.type,
  })
  if (depositKind && depositKind !== 'awaiting') {
    const failedKind = depositKind === 'failed' || depositKind === 'sync'
    return {
      orderLabel,
      status: {
        kind: failedKind ? 'failed' : 'needsAction',
        badge: `deposit.${depositKind}`,
        embeddedTone:
          depositKind === 'review' || depositKind === 'handoff'
            ? 'attention'
            : failedKind
              ? 'critical'
              : 'warning',
      },
      chatUrl: null,
      confirmable: false,
      cancelable: false,
      changeRequest: null,
      shipping: null,
      deposit: { kind: depositKind },
      duplicate: null,
    }
  }
  if (
    item.reason.type === 'delivery_request' ||
    item.reason.type === 'shipping_not_reachable'
  ) {
    const reachable = item.reason.type === 'delivery_request'
    const contact = customerContact(item.customer_phone)
    return {
      orderLabel,
      status: reachable
        ? {
            kind: 'needsAction',
            badge:
              shippingRequestKind(item.shipping) === 'address'
                ? 'changeAddress'
                : 'reschedule',
          }
        : { kind: 'noWhatsApp', badge: 'noWhatsApp' },
      chatUrl: reachable ? (contact?.whatsAppUrl ?? null) : null,
      confirmable: false,
      cancelable: false,
      changeRequest: null,
      shipping: { canResolve: canAct, contact: reachable ? contact : null },
      deposit: null,
      duplicate: null,
    }
  }
  if (item.reason.type === 'possible_duplicate') {
    const earlier = item.duplicate_of ?? null
    return {
      orderLabel,
      status: { kind: 'needsAction', badge: 'possibleDuplicate' },
      chatUrl: null,
      confirmable: false,
      cancelable: canAct && canCancelNeedsActionItem(item),
      changeRequest: null,
      shipping: null,
      deposit: null,
      duplicate: {
        earlierLabel: formatOrderNumber(earlier?.order_number ?? null),
        earlier,
        canSend:
          canAct && hasCapability(item.capabilities, 'send_held_duplicate'),
        canRequestDeposit:
          canAct && hasCapability(item.capabilities, 'request_deposit'),
      },
    }
  }
  if (item.reason.type === 'risky_customer') {
    return {
      orderLabel,
      status: { kind: 'needsAction', badge: 'riskyCustomer' },
      chatUrl: null,
      confirmable: false,
      cancelable: canAct && canCancelNeedsActionItem(item),
      changeRequest: null,
      shipping: null,
      deposit: null,
      duplicate: {
        earlierLabel: null,
        earlier: null,
        canSend:
          canAct && hasCapability(item.capabilities, 'send_held_duplicate'),
        canRequestDeposit:
          canAct && hasCapability(item.capabilities, 'request_deposit'),
      },
    }
  }
  if (item.reason.type === 'change_requested') {
    const contact = customerContact(item.customer_phone)
    return {
      orderLabel:
        formatOrderNumber(item.order_number) ??
        `${fallbackPrefix} ${item.order_id.slice(0, 8)}`,
      status: { kind: 'needsAction', badge: 'changeRequested' },
      chatUrl: contact?.whatsAppUrl ?? null,
      confirmable: false,
      cancelable: false,
      changeRequest: {
        ackMissing: item.change_request
          ? isAckMissing(item.change_request)
          : false,
        contact,
      },
      shipping: null,
      deposit: null,
      duplicate: null,
    }
  }
  return {
    orderLabel:
      formatOrderNumber(item.order_number) ??
      `${fallbackPrefix} ${item.order_id.slice(0, 8)}`,
    status: noWhatsApp
      ? { kind: 'noWhatsApp', badge: 'noWhatsApp' }
      : failed
        ? { kind: 'failed', badge: 'failed' }
        : { kind: 'needsAction', badge: 'noReply' },
    chatUrl: failed || noWhatsApp ? null : whatsAppChatUrl(item.customer_phone),
    confirmable:
      canAct &&
      hasCapability(item.capabilities, 'merchant_manual_confirmation'),
    cancelable: canAct && canCancelNeedsActionItem(item),
    changeRequest: null,
    shipping: null,
    deposit: null,
    duplicate: null,
  }
}
