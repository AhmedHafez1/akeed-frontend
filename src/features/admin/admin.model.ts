import type { ShippingMessageState } from '@/features/dashboard'

export type AdminHealthStatus = 'healthy' | 'attention_required' | 'critical'

export type AdminCreditBalanceState = 'none' | 'ok' | 'low' | 'zero' | 'debt'

export interface AdminUsage {
  pools?: import('@/shared/types/usagePools').UsagePools
  used: number
  limit: number
  remaining: number
  percent: number
}

/** Everything added to a prepaid account, what sends used and what is left. */
export interface AdminCreditUsage {
  added: number
  used: number
  left: number
  percent: number
}

export type AdminStoreBilling =
  | {
      model: 'plan'
      plan: string | null
      subscription_status: string | null
      usage: AdminUsage
    }
  | {
      model: 'credits'
      account_status: string
      /** Messages left: one Akeed message, EGP 1. Can end in .5. */
      balance: number
      held: number
      debt: number
      usage: AdminCreditUsage
      balance_state: AdminCreditBalanceState
    }

export interface AdminCustomerCountries {
  top: string | null
  /** Share (0-100) of the orders whose country is known. */
  share: number | null
  count: number
}

/**
 * The store's own-number connection as the list sees it. `lastSender` is
 * history: which number the last accepted message went from, never whether
 * the number is ready now.
 */
export interface AdminStoreWhatsapp {
  state: string | null
  reason: string | null
  lastSender: string | null
  lastSenderReason: string | null
}

/** Staff view of one organization's connection: readiness now, per template. */
export interface AdminWhatsappConnection {
  state: string
  displayPhoneNumber: string | null
  signupPath: string
  health: {
    stateReason: string | null
    qualityRating: string | null
    degradedClass: string | null
    lastCheckedAt: string | null
  }
  templates: { total: number; ready: number; pending: number; rejected: number }
  templateDetails: {
    key: string
    language: string
    status: string
    readiness: { kind: string; reason: string }
  }[]
}

export interface AdminStore {
  whatsapp?: AdminStoreWhatsapp
  integration_id: string
  org_id: string
  platform: string
  organization_name: string
  store_name: string
  shop_domain: string | null
  source_identity: string
  merchant_whatsapp_phone: string | null
  /** When a paying store is next charged; null without a live recurring plan. */
  next_charge_at: string | null
  country_code: string | null
  /** Where the store's customers' phones are from, over its real orders. */
  customer_countries: AdminCustomerCountries
  timezone: string | null
  installed_at: string
  lifecycle_status: string
  onboarding_status: string
  plan: string | null
  subscription_status: string | null
  usage: AdminUsage
  billing: AdminStoreBilling
  auto_confirmation_enabled: boolean
  test_message_status: string
  first_eligible_real_order_at: string | null
  activated_at: string | null
  last_activity_at: string | null
  /** When the merchant last opened Akeed; null if never since tracking began. */
  last_opened_at: string | null
  /** UTC days in the last 30 the merchant opened Akeed. */
  opened_days_30: number
  /** Whether staff may delete this store and its whole organization. */
  can_delete?: boolean
  health: {
    status: AdminHealthStatus
    top_signal: string | null
    signal_count: number
    signals: string[]
    /** Absent from an older backend. */
    levels?: Record<string, AdminSignalLevel>
    details?: AdminSignalDetails
  }
  data_quality: string[]
}

export type AdminSignalLevel = 'critical' | 'attention'

/** Short, non-personal facts behind each active health signal. */
export interface AdminSignalDetails {
  orders_not_eligible?: {
    received: number
    eligible: number
    skipped: number
    top_reason: string | null
    top_payment_method: string | null
  }
  paid_store_uninstalled?: {
    plan: string | null
    uninstalled_at: string | null
    paid_through_at: string | null
  }
  store_uninstalled?: { uninstalled_at: string | null }
  reinstalled_without_plan?: {
    previous_plan: string | null
    lost_at: string | null
    reinstalled_at: string | null
  }
  subscription_blocked?: { status: string | null }
  usage_critical?: AdminSignalUsageDetail
  usage_attention?: AdminSignalUsageDetail
  failed_verification_rate?: { failed: number; total: number }
  webhook_failures?: { count: number }
  extra_messages_billing?: {
    failed_reports: number
    overdue_reports: number
    /** The last daily comparison with Shopify; null until one ran. */
    akeed_count: number | null
    shopify_count: number | null
    checked_at: string | null
  }
  credits_exhausted?: AdminSignalCreditDetail
  credits_low?: AdminSignalCreditDetail
  onboarding_incomplete?: { since: string | null }
  no_eligible_order?: { since: string | null }
  no_recent_activity?: { since: string | null }
}

export interface AdminSignalUsageDetail {
  percent: number
  used: number
  limit: number
}

export interface AdminSignalCreditDetail {
  available: number
  debt: number
}

/** Unique store orders received over the last days, in the store's zone. */
export interface AdminStoreOrderIntake {
  time_zone: string
  days: Array<{
    day: string
    received: number
    eligible: number
    skipped: number
  }>
  skip_reasons: Array<{ reason: string; count: number }>
  payment_methods: Array<{ name: string; count: number }>
}

/** The plan a reinstalled store had before, and whether it has one now. */
export interface AdminStoreReinstall {
  previous_plan: string | null
  lost_at: string | null
  reinstalled_at: string
  has_active_plan: boolean
}

export interface AdminStoresResponse {
  summary: Record<string, number>
  data: AdminStore[]
  next_cursor: string | null
  evaluated_at: string
}

export interface AdminStoreMilestone {
  key: string
  at: string | null
  estimated: boolean
}

export interface AdminStoreDetail extends AdminStore {
  created_at: string | null
  last_synced_at: string | null
  billing_activated_at: string | null
  /**
   * End of the paid period a reinstalled store is using without a Shopify
   * subscription (`subscription_status` = `paid_through`); null otherwise.
   */
  paid_through_at?: string | null
  settings: {
    default_language: string
    shipping_currency: string
    follow_up_enabled: boolean
    follow_up_delay_minutes: number
    escalation_enabled: boolean
    /** Absent when an older backend does not expose these preferences. */
    acknowledgment_enabled?: boolean
    shipping_notifications_enabled?: boolean
    auto_cancel_enabled?: boolean
    quiet_hours_enabled: boolean
    quiet_hours_start: string | null
    quiet_hours_end: string | null
    send_delay_minutes: number
  }
  milestones: AdminStoreMilestone[]
  /** Absent from an older backend. */
  order_intake?: AdminStoreOrderIntake
  reinstall?: AdminStoreReinstall | null
  verification_totals: {
    total: number
    test: number
    sent: number
    confirmation_rate?: { rate: number | null; confirmed: number; sent: number }
    by_status: Record<string, number>
    failed_24h: number
    total_24h: number
  }
}

/** The store's logo, banner and logo-header switch. */
export interface AdminStoreLogoHeader {
  enabled: boolean
  logo_url: string | null
  banner_url: string | null
  updated_at: string | null
}

export type AdminReviewPromptEventName =
  | 'enabled'
  | 'shown'
  | 'review_clicked'
  | 'snoozed'
  | 'dismissed'
  | 'dont_ask_again'
  | 'admin_disabled'
  | 'clicked'
  | 'result'
  | 'declined'
  | 'reset'

/** One step in a store's App Store review requests. */
export interface AdminReviewPromptEvent {
  id: string
  request_id: string
  event: AdminReviewPromptEventName
  /** The Reviews API answer, on a `result` event. */
  result_code?: string | null
  actor_type: 'admin' | 'merchant'
  actor_id: string | null
  at: string
}

/**
 * Where the merchant stands with the review card. An expired snooze is
 * reported as eligible.
 */
export type AdminReviewPromptState =
  | 'eligible'
  | 'snoozed'
  | 'declined'
  | 'clicked'
  | 'reviewed_prompted'
  | 'reviewed'
  | 'ineligible'

/** What the merchant's card would show right now. */
export interface AdminReviewPromptPreview {
  variant: 'results' | 'fallback'
  confirmed: number | null
  canceled: number | null
  since: string | null
}

/** The staff switch that asks a Shopify merchant for a review. */
export interface AdminStoreReviewPrompt {
  /** A request is open and waiting for the merchant's answer. */
  enabled: boolean
  request_id: string | null
  enabled_at: string | null
  enabled_by: string | null
  /** The merchant chose "Don't ask again"; final. */
  opted_out: boolean
  opted_out_at: string | null
  last_event: {
    event: string
    actor_type: 'admin' | 'merchant'
    at: string
  } | null
  events: AdminReviewPromptEvent[]
  /** The fields below are absent from an older backend. */
  state?: AdminReviewPromptState
  snoozed_until?: string | null
  snooze_count?: number
  shown_count?: number
  last_shown_at?: string | null
  last_result_code?: string | null
  preview?: AdminReviewPromptPreview
}

export interface AdminStoreDetailResponse {
  store: AdminStoreDetail
  /** Absent from an older backend. */
  logo_header?: AdminStoreLogoHeader
  /** Shopify stores only; absent from an older backend. */
  review_prompt?: AdminStoreReviewPrompt
  evaluated_at: string
}

export interface AdminStoreVerification {
  id: string
  status: string
  reason: string | null
  failure_code: string | null
  failure_title: string | null
  order_number: string | null
  external_order_id: string
  is_test: boolean
  customer_name: string | null
  customer_phone_masked: string
  customer_country: string | null
  total_price: string | null
  currency: string | null
  attempts: number
  follow_up_attempts: number
  /**
   * A first confirmation awaiting review that no WhatsApp message id shows
   * went out; staff may mark it not sent and resend it. Absent from older
   * backends.
   */
  resend_dispatch_id?: string | null
  template_name: string | null
  language_code: string | null
  cancellation_source: string | null
  created_at: string
  updated_at: string | null
  last_sent_at: string | null
  delivered_at: string | null
  read_at: string | null
  confirmed_at: string | null
  canceled_at: string | null
  expired_at: string | null
  no_reply_at: string | null
  follow_up_sent_at: string | null
  shipping?: ShippingMessageState | null
}

export interface AdminStoreVerificationsResponse {
  data: AdminStoreVerification[]
  next_cursor: string | null
  total_count: number
}

export interface FunnelStage {
  stage: string
  reached: number
  overall_rate: number
  step_rate: number
  average_time_from_previous_seconds: number | null
  time_sample_size: number
  capture: 'exact' | 'estimated' | 'mixed' | 'unavailable'
  coverage_percent: number
}

export interface AdminFunnelResponse {
  cohort: {
    installed_from: string | null
    installed_to: string | null
    installed_count: number
  }
  stages: FunnelStage[]
  active_after_7_days: {
    eligible_installations: number
    reached: number
    rate: number
  }
  uninstall: {
    count: number
    rate: number
    average_time_from_install_seconds: number | null
  }
  data_quality: {
    exact: number
    estimated: number
    unavailable: number
    notes: string[]
  }
  evaluated_at: string
}

export interface AdminDispatchResendResponse {
  dispatchId: string
  state: 'rejected'
  retry: { orderId: string; duplicate: boolean }
}
