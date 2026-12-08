'use client'

import { api, fetchWithAuth } from '@/shared/lib/auth'
import type { UsagePools } from '@/shared/types/usagePools'
import type { PlanFeatureMap } from '@/shared/types/planFeatures'
import { getErrorMessage, parseJsonResponse } from '@/shared/lib/http'
import type {
  TemplateMessage,
  TemplateMessageVariable,
} from '@/shared/lib/templateMessage'
import type { MessageLanguage } from '@/shared/lib/messageLanguage'
import type {
  IntegrationOnboardingState,
  OnboardingBillingPlanConfig,
  OnboardingSettingsPayload,
} from '@/features/onboarding'
import type { MerchantBranding } from './brandingApi'
import type {
  DepositSettingsPayload,
  DepositSettingsView,
} from '../domain/depositSettings'

/** One style a merchant may choose, with the message it sends. */
export interface CodTemplateDefinition {
  language: MessageLanguage
  variant: string
  metaTemplateName: string
  metaLanguageCode: string
  bodyParameterOrder: TemplateMessageVariable[]
  message: TemplateMessage
  /**
   * Absent on a style the merchant may choose. Otherwise the style is shown
   * but locked: WhatsApp is still reviewing it (`in_review`), or it is
   * approved and not switched on yet (`not_enabled`).
   */
  availability?: TemplateStyleLock
  /**
   * Whether the style has a usable change-request version for this store.
   * Absent from an older backend.
   */
  changeRequest?: boolean
}

export type TemplateStyleLock = 'in_review' | 'not_enabled'

type ByMessageLanguage<T> = Record<MessageLanguage, T>

export interface SettingsResponse {
  state: IntegrationOnboardingState
  acknowledgment?: {
    available: boolean
    creditsPerMessage: number
    ownNumberCreditsPerMessage?: number
    /** One Akeed-number message, as money. Absent from an older backend. */
    akeedMessagePriceMinor?: number
    /** One own-number message, as money. Absent from an older backend. */
    ownNumberMessagePriceMinor?: number
    previews: ByMessageLanguage<
      Record<string, { confirmed: string | null; canceled: string | null }>
    >
  }
  /**
   * The Shipped message for the Shipping tab's preview, per language (null
   * where none exists), and a sample tracking line in each language. Present
   * only with the state's shipping fields.
   */
  shipping?: {
    messages: ByMessageLanguage<TemplateMessage | null>
    trackingSamples: ByMessageLanguage<string>
  }
  /** COD deposit settings; present only while the store is offered deposits. */
  deposit?: DepositSettingsView
  /** The store's logo and banner. Absent from an older backend. */
  branding?: MerchantBranding
  /** What the store's plan includes; absent from an older backend. */
  planFeatures?: PlanFeatureMap
  billing: {
    plans: OnboardingBillingPlanConfig[]
    isFreePlanClaimed: boolean
    /** The plan the store pays for now; null while none is live. Absent from an older backend. */
    currentPlanId?: OnboardingBillingPlanConfig['id'] | null
    /**
     * While the store uses days it paid for before a reinstall: when they end.
     * Subscribing now is charged from then. Absent from an older backend.
     */
    paidThroughAt?: string | null
    usage: {
      pools?: UsagePools | null
      used: number
      limit: number
      periodStart: string | null
      periodEnd: string | null
    }
    /** Accepted customer messages in the last 30 days, tests excluded. */
    messagesSentLast30Days?: number
    /** The same messages by the plan pool that paid for each. Absent from an older backend. */
    messagesSentLast30DaysByPool?: { akeed: number; ownNumber: number }
  }
  template: {
    /** Every message language, usable or not, in display order. */
    languages: MessageLanguage[]
    /**
     * The languages a store can be set to. A language outside this list has
     * no approved message yet: its styles are locked and it cannot be saved.
     */
    liveLanguages: MessageLanguage[]
    defaultPreviewLanguage: MessageLanguage
    /** Style ids; null for a language that is not live. */
    defaults: ByMessageLanguage<string | null>
    selected: ByMessageLanguage<string | null>
    variants: ByMessageLanguage<CodTemplateDefinition[]>
    /** The selected message per language; null when it is not live. */
    messages: ByMessageLanguage<TemplateMessage | null>
    /**
     * The "Request a change" label as each language sends it. Absent from an
     * older backend.
     */
    changeButtons?: ByMessageLanguage<string>
    /**
     * The reminder styles, present only while the backend offers them.
     * `selected` is null for "same as the first message".
     */
    reminder?: {
      selected: ByMessageLanguage<string | null>
      variants: ByMessageLanguage<CodTemplateDefinition[]>
    }
    /** Arabic style by the customer's country, present only when offered. */
    arabicAuto?: { selected: boolean }
  }
}

/**
 * Whether the store's sender has an approved three-button message for the
 * selected languages and styles. Only `ready` is shown.
 */
export interface ChangeRequestReadiness {
  ready: boolean
  variants?: {
    ready: boolean
    reason: string | null
    sender: string
    branding_supported?: boolean
  }[]
}

/** Read on its own route: it checks the template catalog, so only Settings asks. */
export async function fetchChangeRequestReadiness(): Promise<ChangeRequestReadiness> {
  const { readiness } = await api.get<{ readiness: ChangeRequestReadiness }>(
    '/api/onboarding/change-request-readiness',
    { cache: 'no-store' }
  )
  return readiness
}

export async function fetchSettings(): Promise<SettingsResponse> {
  const response = await fetchWithAuth('/api/settings', {
    method: 'GET',
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(await getErrorMessage(response))
  }

  return parseJsonResponse<SettingsResponse>(response)
}

/**
 * Rejects with the `ApiError` from `api.*`, so callers can map a stable
 * `code` to an inline field error.
 */
/** The deposit request a customer would get, filled for a sample order. */
export interface DepositPreviewResponse {
  language: MessageLanguage
  body: string
  button: { label: string } | null
  orderNumber: string
  orderTotal: string
  depositAmount: string
}

/**
 * Fills the deposit request from unsaved settings. The server saves,
 * queues and charges nothing; it rejects an incomplete draft with the same
 * coded field errors as a save.
 */
export function previewDepositMessage(
  deposit: DepositSettingsPayload,
  language: MessageLanguage
): Promise<DepositPreviewResponse> {
  return api.post<DepositPreviewResponse>(
    '/api/settings/deposit/preview',
    { deposit, language },
    { cache: 'no-store' }
  )
}

export function saveSettings(
  payload: OnboardingSettingsPayload
): Promise<SettingsResponse> {
  return api.patch<SettingsResponse>('/api/settings', payload)
}
