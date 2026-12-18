export type CreditAccountStatus = 'active' | 'not_provisioned' | 'suspended'

export type PurchaseStatus =
  | 'canceled'
  | 'expired'
  | 'failed'
  | 'pending'
  | 'refunded'
  | 'successful'

export type DisputeStatus = 'lost' | 'none' | 'open' | 'won'

export type LedgerType =
  | 'own_number_pack'
  | 'own_number_pack_reversal'
  | 'chargeback_reinstatement'
  | 'chargeback_reversal'
  | 'consumption'
  | 'failure_reversal'
  | 'free_grant'
  | 'purchase'
  | 'refund_reversal'
  | 'staff_adjustment'

export type LedgerActorType = 'akeed_staff' | 'meta' | 'paymob' | 'system'

export type LedgerReasonCode =
  | 'own_number_messages'
  | 'own_number_messages_returned'
  | 'chargeback_reinstated'
  | 'chargeback_reversed'
  | 'delivery_failure_restored'
  | 'launch_grant'
  | 'message_accepted'
  | 'payment_verified'
  | 'refund_reversed'
  | 'staff_adjustment'

/** A top-up of at least `minTotalMinor` earns `percent` more messages. */
export interface BonusTier {
  minTotalMinor: number
  percent: number
}

export interface CreditSummary {
  billingEnabled: boolean
  /** Standalone bulk order import is switched on. Absent means off. */
  bulkImportEnabled?: boolean
  status: CreditAccountStatus
  postedBalance: number
  heldCredits: number
  availableCredits: number
  /** `availableCredits` as money. Absent from an older backend. */
  balanceMinor?: number
  debtCredits: number
  lowBalanceThreshold: number
  freeGrant: {
    granted: boolean
    quantity: number
    grantedAt: string | null
  }
  price: {
    /** One displayed credit. */
    unitPriceMinor: number
    /** One message from the Akeed number. */
    messagePriceMinor: number
    /** Credits one message from the Akeed number uses. */
    creditsPerMessage: number
    /** Credits one message from the merchant's own number uses. Absent from an older backend. */
    ownNumberCreditsPerMessage?: number
    /** One Akeed message, as money. Absent from an older backend. */
    akeedMessagePriceMinor?: number
    /** One message from the merchant's own number, as money. */
    ownNumberMessagePriceMinor?: number
    currency: string
  }
  range: { min: number; max: number; step: number }
  /** Top-up bonus tiers, ascending. Absent from an older backend. */
  bonusTiers?: BonusTier[]
  canPurchase: boolean
  purchaseDenialReason: string | null
}

export interface LedgerEntry {
  id: string
  type: LedgerType
  quantity: number
  actorType: LedgerActorType
  reasonCode: LedgerReasonCode
  postedBalanceAfter: number
  createdAt: string
  purchaseRef: string | null
}

export interface PurchaseSummary {
  reference: string
  status: PurchaseStatus
  disputeStatus: DisputeStatus
  quantity: number
  /** Bonus displayed credits granted with the purchase. Absent from an older backend. */
  bonusQuantity?: number
  unitPriceMinor: number
  totalMinor: number
  currency: string
  refundedMinor: number
  reconciliationRequired: boolean
  checkoutExpiresAt: string | null
  createdAt: string
  updatedAt: string
}

export type PurchaseDetail = PurchaseSummary

export interface CreatePurchaseResponse extends PurchaseSummary {
  checkoutUrl: string | null
  duplicate: boolean
  code?: string
}

export interface PagedResponse<T> {
  items: T[]
  nextCursor: string | null
  limit: number
}
