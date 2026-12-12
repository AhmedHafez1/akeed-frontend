/**
 * COD deposits as the merchant sees them. Amounts are minor units of
 * `currency`; the server computes every amount, the client never derives
 * the COD to collect from the others.
 */

export type DepositState =
  | 'pending'
  | 'requested'
  | 'request_failed'
  | 'receipt_received'
  | 'received'
  | 'receipt_rejected'
  | 'waived'
  | 'voided'

export type DepositRequestFailure =
  | 'no_allowance'
  | 'window_closed'
  | 'send_failed'
  | 'text_unavailable'

export type DepositHandoffState =
  | 'pending'
  | 'manual_required'
  | 'edit_failed'
  | 'review_required'
  | 'reconciliation_required'
  | 'reviewing'
  | 'manual_confirmed'
  | 'ready'

export type DepositSyncState = 'pending' | 'synced' | 'failed'

export type DepositReceiptState =
  | 'pending'
  | 'saved'
  | 'failed'
  | 'expired'
  | 'redacted'

export type DepositAction =
  | 'received'
  | 'reject'
  | 'waive'
  | 'cancel_overdue'
  | 'retry_sync'
  | 'review_balance'
  | 'confirm_handoff'
  | 'mark_refund_reviewed'

/** Why a deposit reply did not go out. */
export type DepositReplyOutcome = 'outside_window' | 'window_closed' | string

/** The `deposit` of a list row and the core of the details response. */
export interface DepositSummary {
  id: string
  state: DepositState
  revision: number
  requestFailure: DepositRequestFailure | null
  requestedAmountMinor: number
  receivedAmountMinor: number | null
  currency: string
  codToCollectMinor: number | null
  orderTotalMinor: number | null
  handoffState: DepositHandoffState | null
  syncState: DepositSyncState | null
  hasReceipt: boolean
  receiptState: DepositReceiptState | null
  dueAt: string | null
  overdueAt: string | null
  replyOutcome: DepositReplyOutcome | null
  /** Empty for viewers: the server decides what may be done. */
  allowedActions: DepositAction[]
}

export interface DepositReceipt {
  id: string
  state: DepositReceiptState
  contentType: string | null
  expiresAt: string | null
  failureCode: string | null
  receivedAt: string
}

/** `GET /api/verifications/:id/deposit`. */
export interface DepositDetail extends DepositSummary {
  receipt: DepositReceipt | null
}

export function isDepositSyncPending(
  deposit: Pick<DepositSummary, 'state' | 'syncState'> | null | undefined
): boolean {
  return (
    deposit?.syncState === 'pending' &&
    (deposit.state === 'received' || deposit.state === 'waived')
  )
}

/** `GET …/receipts/:receiptId`: a short-lived link, never stored. */
export interface DepositReceiptLink {
  url: string
  expiresIn: number
}

export const DEPOSIT_NEEDS_ACTION_REASONS = [
  'deposit_refund_check',
  'deposit_discount_failed',
  'deposit_cod_handoff_required',
  'deposit_reconciliation_required',
  'deposit_receipt_review',
  'deposit_overdue',
  'deposit_request_failed',
] as const

export type DepositNeedsActionReason =
  (typeof DEPOSIT_NEEDS_ACTION_REASONS)[number]

export function isDepositReason(
  reason: string | null | undefined
): reason is DepositNeedsActionReason {
  return (DEPOSIT_NEEDS_ACTION_REASONS as readonly string[]).includes(
    reason ?? ''
  )
}

/** The one-line status a deposit order wears in lists and details. */
export type DepositStatusKind =
  | 'awaiting'
  | 'review'
  | 'handoff'
  | 'received'
  | 'reconciliation'
  | 'overdue'
  | 'failed'
  | 'sync'
  | 'syncing'
  | 'refund'

const KIND_BY_REASON: Record<DepositNeedsActionReason, DepositStatusKind> = {
  deposit_refund_check: 'refund',
  deposit_discount_failed: 'sync',
  deposit_cod_handoff_required: 'handoff',
  deposit_reconciliation_required: 'reconciliation',
  deposit_receipt_review: 'review',
  deposit_overdue: 'overdue',
  deposit_request_failed: 'failed',
}

/**
 * An accepted deposit keeps its label while collection work is tracked by
 * the server's action reason, except while Shopify is being updated or the
 * update failed. Cancellation and refund keep their own status.
 */
export function depositStatusKind(row: {
  status: string
  action_reason?: string | null
  deposit?: DepositSummary | null
}): DepositStatusKind | null {
  if (
    row.deposit?.state === 'received' &&
    row.status !== 'canceled' &&
    row.action_reason !== 'deposit_refund_check'
  ) {
    if (
      row.deposit.syncState === 'failed' ||
      row.deposit.handoffState === 'edit_failed'
    )
      return 'sync'
    return row.deposit.syncState === 'pending' ? 'syncing' : 'received'
  }
  if (isDepositReason(row.action_reason))
    return KIND_BY_REASON[row.action_reason]
  if (row.status === 'awaiting_deposit') return 'awaiting'
  return null
}

/**
 * The button a list row shows beside "…" when its deposit needs the
 * merchant: a receipt to look at, or other deposit work in the details.
 */
export type DepositRowAction = 'review' | 'check'

const CHECK_KINDS: ReadonlySet<DepositStatusKind> = new Set([
  'overdue',
  'handoff',
  'sync',
  'reconciliation',
  'refund',
])

export function depositRowAction(
  row: Parameters<typeof depositStatusKind>[0]
): DepositRowAction | null {
  const kind = depositStatusKind(row)
  if (kind === 'review') return 'review'
  return kind && CHECK_KINDS.has(kind) ? 'check' : null
}

/** Where the money stands, for the strip at the top of the details. */
export type DepositMoneyStage = 'pending' | 'accepted' | 'waived' | 'hidden'

export function depositMoneyStage(
  deposit: DepositSummary,
  canceled: boolean
): DepositMoneyStage {
  if (canceled || deposit.state === 'voided') return 'hidden'
  if (deposit.state === 'waived') return 'waived'
  if (deposit.state === 'received') return 'accepted'
  return 'pending'
}

/** How a footer action is drawn: one primary, secondaries, one plain link. */
export type DepositActionPlacement = 'primary' | 'secondary' | 'plain'

const PLACEMENT: Record<DepositAction, DepositActionPlacement> = {
  received: 'primary',
  confirm_handoff: 'primary',
  review_balance: 'primary',
  cancel_overdue: 'primary',
  mark_refund_reviewed: 'primary',
  retry_sync: 'primary',
  reject: 'secondary',
  waive: 'plain',
}

/**
 * The footer for the actions the server allows, in the approved layout: at
 * most one primary, the rest secondary, Skip deposit as a plain link.
 * "Deposit received" is offered once there is a receipt to look at; an
 * overdue order leads with Cancel order; a failed Shopify update leads with
 * Try again, beside "Use my shipping workflow".
 */
export function depositFooter(deposit: DepositSummary): {
  primary: DepositAction | null
  secondary: DepositAction[]
  plain: DepositAction | null
} {
  const order: DepositAction[] = [
    'retry_sync',
    'cancel_overdue',
    'received',
    'review_balance',
    'confirm_handoff',
    'mark_refund_reviewed',
    'reject',
    'waive',
  ]
  const offered = deposit.allowedActions.filter(
    (action) =>
      action !== 'received' ||
      (deposit.state === 'receipt_received' && deposit.hasReceipt)
  )
  const allowed = order.filter((action) => offered.includes(action))
  const primary =
    allowed.find((action) => PLACEMENT[action] === 'primary') ?? null
  return {
    primary,
    secondary: allowed.filter(
      (action) => action !== primary && PLACEMENT[action] !== 'plain'
    ),
    plain: allowed.find((action) => PLACEMENT[action] === 'plain') ?? null,
  }
}

/** Decisions that change money or the order ask before they are sent. */
export function needsConfirmation(action: DepositAction): boolean {
  return action !== 'retry_sync' && action !== 'review_balance'
}
