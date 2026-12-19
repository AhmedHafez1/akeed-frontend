import type { MessageLanguage } from '@/shared/lib/messageLanguage'
import type { TemplateMessage } from '@/shared/lib/templateMessage'
import type { BillingCheckoutMode } from '@/shared/types/billingCheckout'
import {
  PLAN_IDS,
  type PlanFeature,
  type PlanId,
} from '@/shared/types/planFeatures'

export interface BillingManagement {
  mode: 'shopify' | 'manual'
  canManageBilling: boolean
}

/**
 * The store's message language: one language, `auto` by number, or
 * `storefront`, the language the customer shopped in (Shopify stores).
 */
export type IntegrationOnboardingLanguage =
  | 'auto'
  | 'storefront'
  | MessageLanguage

/**
 * The id of a message style. The styles a store may choose come from the
 * settings response (`template.variants`), never from a list in this app.
 */
export type ArabicCodTemplateVariantId = string

export type EnglishCodTemplateVariantId = string

export type IntegrationOnboardingStatus = 'pending' | 'completed'

export type CreditAccountStatus = 'active' | 'suspended'

export type StandaloneSetupBlockedReason =
  | 'source_invalid'
  | 'account_suspended'
  | 'pilot_entitlement_missing'
  | 'merchant_name_missing'
  | 'language_invalid'
  | 'cod_default_invalid'
  | 'automation_invalid'
  | 'timezone_invalid'

/** Setup blockers only a connected source can have. */
export type SourceSetupBlockedReason =
  | 'order_defaults_missing'
  | 'webhook_secrets_missing'
  | 'credentials_rejected'
  | 'source_disconnected'
  | 'webhook_disabled'

export type SetupBlockedReason =
  | StandaloneSetupBlockedReason
  | SourceSetupBlockedReason

/**
 * Whether this deployment holds the shared Akeed sender's credentials. It
 * says nothing about delivery, template approval or number quality.
 */
export interface MessagingSenderStatus {
  sender: 'akeed_shared'
  status: 'configured' | 'not_configured' | 'unknown'
}

/** The connection of a source whose platform describes one. */
export interface SourceSetup {
  connectionState: 'connected' | 'disconnected'
  disconnectedAt: string | null
  store: { reference: string | null; verified: boolean }
  orderDefaults: { currency: string | null; phoneCountry: string | null }
  sender: MessagingSenderStatus
  canComplete: boolean
  blockedReasons: SetupBlockedReason[]
}

export const AUTOMATION_TIMEZONES = [
  'Asia/Riyadh',
  'Asia/Dubai',
  'Asia/Qatar',
  'Asia/Kuwait',
  'Asia/Bahrain',
  'Asia/Muscat',
  'Asia/Amman',
  'Africa/Cairo',
  'Africa/Casablanca',
  'Africa/Tripoli',
  'UTC',
] as const

export type AutomationTimezone = (typeof AUTOMATION_TIMEZONES)[number]

export interface IntegrationOnboardingState {
  sendingAvailability?: import('@/shared/types/sendingAvailability').SendingAvailability
  integrationId: string
  source: {
    platformType: string
    identity: string
  }
  onboardingStatus: IntegrationOnboardingStatus
  isOnboardingComplete: boolean
  storeName: string | null
  defaultLanguage: IntegrationOnboardingLanguage
  isAutoVerifyEnabled: boolean
  acknowledgmentEnabled?: boolean
  /** "Request a change" on future messages. Absent from an older backend. */
  changeRequestsEnabled?: boolean
  changeRequestMode?: 'off' | 'manual' | 'automatic'
  automaticOrderEditsAvailable?: boolean
  /**
   * Shipping notifications: the switch, the fulfillment trigger and the
   * tags. Absent where the feature does not exist (Shopify only, behind the
   * server's switch), and then the Shipping tab is hidden.
   */
  shippingNotificationsEnabled?: boolean
  shippingFulfillmentTriggerEnabled?: boolean
  shippingTags?: string[]
  assumeCodWhenPaymentMissing: boolean
  shippingCurrency: string
  /** The latest real order's currency, which a message preview writes. */
  messageCurrency?: string
  avgShippingCost: number
  billingPlanId: OnboardingBillingPlanId | null
  billingStatus: string | null
  /**
   * While the store uses days it paid for before a reinstall
   * (`billingStatus` = `paid_through`): when they end. Absent from an older
   * backend.
   */
  paidThroughAt?: string | null
  billingManagement?: BillingManagement
  billingCheckoutMode?: BillingCheckoutMode
  followUpEnabled: boolean
  followUpDelayMinutes: number
  escalationEnabled: boolean
  escalationDelayMinutes: number
  /** Cancel an order in its store once it reaches no reply. Off by default. */
  autoCancelEnabled?: boolean
  customerCancellationMode?: 'tag_order' | 'cancel_in_shopify'
  /** Restock the items of an automatically canceled order (Shopify). */
  autoCancelRestock?: boolean
  /** Let the store tell the customer about the cancellation (Shopify). */
  autoCancelNotifyCustomer?: boolean
  /** Hold orders from Risky customers in Needs action. Absent on older APIs. */
  holdRiskyOrders?: boolean
  quietHoursEnabled: boolean
  quietHoursStart: string | null
  quietHoursEnd: string | null
  /** A curated zone, or the store's own Shopify zone (`shopTimezone`). */
  timezone: string
  /** The Shopify store's IANA zone, offered first as "store time". */
  shopTimezone?: string | null
  sendDelayMinutes: number
  /** The merchant's saved number for the free test; null until one is saved. */
  merchantWhatsappPhone?: string | null
  /** The Shopify store's phone, offered as a prefill for that number. */
  shopPhone?: string | null
  /** Template language the merchant's own test message is sent in. */
  testSendLanguage?: MessageLanguage
  activation?: OnboardingActivation
  usage?: OnboardingUsage | null
  permissions: {
    canUpdateConfiguration: boolean
    canCompleteOnboarding: boolean
  }
  standaloneSetup: {
    canComplete: boolean
    blockedReasons: StandaloneSetupBlockedReason[]
    accountStatus: CreditAccountStatus | null
  } | null
  /** Absent for a source with no connection of its own to describe. */
  sourceSetup?: SourceSetup
}

export interface OnboardingActivation {
  setupCompletedAt: string | null
  testSentAt: string | null
  testConfirmedAt: string | null
  testSkippedAt: string | null
  firstRealConfirmedAt: string | null
  isLive: boolean
  needsPlan: boolean
}

export interface OnboardingUsage {
  pools?: import('@/shared/types/usagePools').UsagePools | null
  used: number
  limit: number
  remaining: number
}

export interface OnboardingStateResponse {
  state: IntegrationOnboardingState
}

export interface CompleteOnboardingSetupPayload {
  storeName: string
  defaultLanguage: IntegrationOnboardingLanguage
  isAutoVerifyEnabled: boolean
  merchantWhatsappPhone: string
}

export type OnboardingClientEvent = 'setup_started' | 'onboarding_exited'

export type OnboardingTestStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'confirmed'
  | 'canceled'
  | 'expired'
  | 'failed'
  | 'no_reply'

/** The merchant's answer to the test. Either one finishes it. */
export type OnboardingTestReply = 'confirmed' | 'canceled'

export interface OnboardingTestAttempt {
  verificationId: string
  status: OnboardingTestStatus
  sentAt: string | null
  deliveredAt: string | null
  readAt: string | null
  confirmedAt: string | null
  canceledAt: string | null
}

/** GET/POST /api/onboarding/test: everything the test step renders. */
export interface OnboardingTestState {
  phone: string | null
  language: MessageLanguage
  /** The test's message: what the merchant's phone receives. */
  message: TemplateMessage
  sample: {
    customerName: string
    orderNumber: string
    total: string
    currency: string
    storeName: string
  }
  test: OnboardingTestAttempt | null
  /** When resend unlocks, on this browser's clock (see `onboardingApi`). */
  resendAvailableAt: string | null
  /** The cooldown as the server reported it: seconds from its response. */
  resendAvailableInSeconds?: number
  sendsRemainingToday: number
  testConfirmedAt: string | null
  testSkippedAt: string | null
}

/**
 * The deposit block of the settings save and of its preview. Money in whole
 * units of the store currency; an absent amount keeps the saved one.
 */
export interface OnboardingDepositSettingsPayload {
  enabled: boolean
  amountType?: 'fixed' | 'percent'
  amountValue?: number | null
  minimumOrderTotal: number | null
  accountHolderName: string | null
  instapayUrl: string | null
  walletNumber: string | null
  note: string | null
  overdueHours: 6 | 12 | 24 | 48
  sendReplies: boolean
  autoCancelUnpaid: boolean
  autoCancelRestock: boolean
  autoCancelNotifyCustomer: boolean
  discountOrder: boolean
  /** Who is asked for a deposit; absent keeps the saved choice. */
  appliesTo?: 'all' | 'risky_only'
}

export interface OnboardingSettingsPayload {
  storeName: string
  defaultLanguage: IntegrationOnboardingLanguage
  isAutoVerifyEnabled: boolean
  acknowledgmentEnabled?: boolean
  changeRequestsEnabled?: boolean
  changeRequestMode?: IntegrationOnboardingState['changeRequestMode']
  shippingNotificationsEnabled?: boolean
  shippingFulfillmentTriggerEnabled?: boolean
  shippingTags?: string[]
  /** COD deposit settings, sent only while the store is offered deposits. */
  deposit?: OnboardingDepositSettingsPayload
  assumeCodWhenPaymentMissing?: boolean
  shippingCurrency?: string
  avgShippingCost?: number
  followUpEnabled?: boolean
  followUpDelayMinutes?: number
  escalationEnabled?: boolean
  escalationDelayMinutes?: number
  autoCancelEnabled?: boolean
  customerCancellationMode?: IntegrationOnboardingState['customerCancellationMode']
  autoCancelRestock?: boolean
  autoCancelNotifyCustomer?: boolean
  holdRiskyOrders?: boolean
  quietHoursEnabled?: boolean
  quietHoursStart?: string
  quietHoursEnd?: string
  timezone?: string
  sendDelayMinutes?: number
  codTemplateArVariant?: ArabicCodTemplateVariantId
  codTemplateEnVariant?: EnglishCodTemplateVariantId
  codTemplateUrVariant?: string
  codTemplateEsVariant?: string
  codTemplateFrVariant?: string
  codTemplateTrVariant?: string
  /** A reminder style, or null for "same as the first message". */
  codReminderArVariant?: string | null
  codReminderEnVariant?: string | null
  codReminderUrVariant?: string | null
  codReminderEsVariant?: string | null
  codReminderFrVariant?: string | null
  codReminderTrVariant?: string | null
  /** The Arabic style follows the customer's country. */
  codTemplateArAuto?: boolean
  merchantWhatsappPhone?: string
}

export const ONBOARDING_BILLING_PLAN_IDS = PLAN_IDS

export type OnboardingBillingPlanId = PlanId

export interface OnboardingBillingPlan {
  id: OnboardingBillingPlanId
  name: string
  monthlyPriceLabel: string
  monthlyVolumeLabel: string
  subtitle: string
  features: string[]
  ctaLabel: string
}

export interface OnboardingBillingResponse {
  confirmationUrl: string
}

export interface OnboardingBillingPlanConfig {
  id: OnboardingBillingPlanId
  name: string
  amount: number
  currencyCode: string
  includedVerifications: number
  /** The separate own-number allowance; absent from older API responses. */
  ownNumberIncludedVerifications?: number
  /** The allowance was set for the store's country (Lite and Basic). */
  allowanceVariesByCountry?: boolean
  /** Features the plan unlocks; absent from an older backend. */
  features?: PlanFeature[]
  /** Own-number messages are shown as unlimited (Pro and Scale). */
  ownNumberUnlimited?: boolean
  /** The price of one extra message, in USD micro-dollars; paid plans only. */
  extraMessageRateMicros?: number
}

export interface OnboardingBillingPlansResponse {
  billingManagement?: BillingManagement
  plans: OnboardingBillingPlanConfig[]
  isFreePlanClaimed: boolean
}

// ─── Standalone onboarding v2 (UI-only) ───────────────────────────────────────
// The three steps of the standalone flow, kept in the URL as `?step=`. They
// describe presentation only and do not affect the API contract.

export const STANDALONE_STEPS = ['store', 'test', 'done'] as const

export type StandaloneStep = (typeof STANDALONE_STEPS)[number]

/**
 * A connected store's setup puts up to two steps before the common ones:
 * connecting the store, and the details only its platform needs.
 */
export const SOURCE_SETUP_STEPS = [
  'connect',
  'details',
  ...STANDALONE_STEPS,
] as const

export type SourceSetupStep = (typeof SOURCE_SETUP_STEPS)[number]

export type StandaloneStoreFieldKey = 'storeName' | 'merchantWhatsappPhone'

export type StandaloneStoreFieldErrors = Partial<
  Record<StandaloneStoreFieldKey, string>
>
