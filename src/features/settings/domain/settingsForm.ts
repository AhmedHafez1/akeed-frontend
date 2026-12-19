import {
  MESSAGE_LANGUAGES,
  type MessageLanguage,
} from '@/shared/lib/messageLanguage'
import type {
  IntegrationOnboardingLanguage,
  IntegrationOnboardingState,
  OnboardingSettingsPayload,
} from '@/features/onboarding'
import type { SettingsResponse } from '../api/settingsApi'
import {
  DEPOSIT_FIELD_ID,
  DEPOSIT_FIELD_ORDER,
  depositErrorFromApi,
  depositFormFromView,
  depositPayloadFromForm,
  validateDepositForm,
  type DepositFieldErrorCode,
  type DepositFieldKey,
  type DepositFormValues,
} from './depositSettings'
import type { TimelineInput } from './automationTimeline'
import {
  escalationGapFromStored,
  escalationStoredFromGap,
  parseCustomDelayMinutes,
  sendDelayChoiceFor,
  sendDelayPresetMinutes,
  type SendDelayChoice,
} from './delayPresets'
import { validateQuietHours, type QuietHoursError } from './quietHours'
import type { SettingsTabId } from './settingsTabs'

/** Mirrors the backend limit: a template variable on every message. */
export const STORE_NAME_MAX_LENGTH = 60

const DEFAULT_QUIET_START = '22:00'
const DEFAULT_QUIET_END = '09:00'
/** The column default; a store still on it never chose a zone. */
const DEFAULT_TIMEZONE = 'Asia/Riyadh'

/**
 * Everything the Message and Timing tabs edit, in the shape the controls use.
 * Delays are whole minutes; the no-reply delay is the gap the tab shows (see
 * `delayPresets.ts`), converted back when the payload is built.
 */
export interface SettingsFormValues {
  storeName: string
  defaultLanguage: IntegrationOnboardingLanguage
  /** The style per language; null while a language has none to choose. */
  codTemplateVariants: Record<MessageLanguage, string | null>
  /**
   * The reminder style per language, null for "same as the first message".
   * Absent while the backend does not offer reminders, so it is never sent.
   */
  codReminderVariants?: Record<MessageLanguage, string | null>
  /** Arabic style by country. Absent while the backend does not offer it. */
  codTemplateArAuto?: boolean
  acknowledgmentEnabled: boolean
  /** Absent while the backend does not offer it, so it is never sent. */
  changeRequestsEnabled?: boolean
  changeRequestMode?: IntegrationOnboardingState['changeRequestMode']
  /**
   * The Shipping tab. Absent where the feature does not exist, so it is
   * never sent; all three are present or absent together.
   */
  shippingNotificationsEnabled?: boolean
  shippingFulfillmentTriggerEnabled?: boolean
  shippingTags?: string[]
  /** The Deposit tab. Absent where the store is not offered deposits. */
  deposit?: DepositFormValues
  isAutoVerifyEnabled: boolean
  sendDelayChoice: SendDelayChoice
  sendDelayCustom: string
  followUpEnabled: boolean
  followUpDelayMinutes: number
  escalationEnabled: boolean
  escalationGapMinutes: number
  autoCancelEnabled: boolean
  customerCancellationMode?: IntegrationOnboardingState['customerCancellationMode']
  autoCancelRestock: boolean
  autoCancelNotifyCustomer: boolean
  /** Absent while the backend does not offer it, so it is never sent. */
  holdRiskyOrders?: boolean
  quietHoursEnabled: boolean
  quietHoursStart: string
  quietHoursEnd: string
  timezone: string
  /** Not shown in the embedded app; sent back unchanged. */
  assumeCodWhenPaymentMissing: boolean
}

export function formFromSettings(
  state: IntegrationOnboardingState,
  template: SettingsResponse['template'],
  deposit?: SettingsResponse['deposit']
): SettingsFormValues {
  return {
    storeName: state.storeName ?? '',
    defaultLanguage: state.defaultLanguage,
    codTemplateVariants: { ...template.selected },
    ...(template.reminder
      ? { codReminderVariants: { ...template.reminder.selected } }
      : {}),
    ...(template.arabicAuto
      ? { codTemplateArAuto: template.arabicAuto.selected }
      : {}),
    acknowledgmentEnabled: state.acknowledgmentEnabled === true,
    ...(state.changeRequestsEnabled === undefined
      ? {}
      : { changeRequestsEnabled: state.changeRequestsEnabled }),
    ...(state.changeRequestMode === undefined
      ? {}
      : { changeRequestMode: state.changeRequestMode }),
    ...(state.shippingNotificationsEnabled === undefined
      ? {}
      : {
          shippingNotificationsEnabled: state.shippingNotificationsEnabled,
          shippingFulfillmentTriggerEnabled:
            state.shippingFulfillmentTriggerEnabled !== false,
          shippingTags: [...(state.shippingTags ?? [])],
        }),
    ...(deposit ? { deposit: depositFormFromView(deposit) } : {}),
    isAutoVerifyEnabled: state.isAutoVerifyEnabled,
    sendDelayChoice: sendDelayChoiceFor(state.sendDelayMinutes),
    sendDelayCustom: String(state.sendDelayMinutes),
    followUpEnabled: state.followUpEnabled,
    followUpDelayMinutes: state.followUpDelayMinutes,
    escalationEnabled: state.escalationEnabled,
    escalationGapMinutes: escalationGapFromStored({
      escalationDelayMinutes: state.escalationDelayMinutes,
      followUpEnabled: state.followUpEnabled,
      followUpDelayMinutes: state.followUpDelayMinutes,
    }),
    autoCancelEnabled: state.autoCancelEnabled === true,
    ...(state.customerCancellationMode === undefined
      ? {}
      : { customerCancellationMode: state.customerCancellationMode }),
    autoCancelRestock: state.autoCancelRestock !== false,
    autoCancelNotifyCustomer: state.autoCancelNotifyCustomer === true,
    ...(state.holdRiskyOrders === undefined
      ? {}
      : { holdRiskyOrders: state.holdRiskyOrders }),
    quietHoursEnabled: state.quietHoursEnabled,
    quietHoursStart: state.quietHoursStart ?? DEFAULT_QUIET_START,
    quietHoursEnd: state.quietHoursEnd ?? DEFAULT_QUIET_END,
    timezone: state.timezone,
    assumeCodWhenPaymentMissing: state.assumeCodWhenPaymentMissing,
  }
}

/**
 * The payload fields that carry each language's style and reminder. A new
 * message language is added here and to `OnboardingSettingsPayload`.
 */
const TEMPLATE_PAYLOAD_FIELDS = {
  ar: { style: 'codTemplateArVariant', reminder: 'codReminderArVariant' },
  en: { style: 'codTemplateEnVariant', reminder: 'codReminderEnVariant' },
  ur: { style: 'codTemplateUrVariant', reminder: 'codReminderUrVariant' },
  es: { style: 'codTemplateEsVariant', reminder: 'codReminderEsVariant' },
  fr: { style: 'codTemplateFrVariant', reminder: 'codReminderFrVariant' },
  tr: { style: 'codTemplateTrVariant', reminder: 'codReminderTrVariant' },
} as const satisfies Record<
  MessageLanguage,
  {
    style: keyof OnboardingSettingsPayload
    reminder: keyof OnboardingSettingsPayload
  }
>

/**
 * The style and reminder of every language. A language with no style (it is
 * not live yet) sends neither field, so the backend is never asked to save a
 * choice it would refuse.
 */
function templateChoicesPayload(
  values: SettingsFormValues
): Partial<OnboardingSettingsPayload> {
  const payload: Partial<Record<string, string | null>> = {}
  for (const language of MESSAGE_LANGUAGES) {
    const style = values.codTemplateVariants[language]
    if (style === null || style === undefined) continue
    const fields = TEMPLATE_PAYLOAD_FIELDS[language]
    payload[fields.style] = style
    if (values.codReminderVariants) {
      payload[fields.reminder] = values.codReminderVariants[language] ?? null
    }
  }
  return payload
}

/** The first-send delay the form currently means; null while invalid. */
export function resolvedSendDelayMinutes(
  values: SettingsFormValues
): number | null {
  return values.sendDelayChoice === 'custom'
    ? parseCustomDelayMinutes(values.sendDelayCustom)
    : sendDelayPresetMinutes(values.sendDelayChoice)
}

/** The timeline of the form as it stands, saved or not. */
export function timelineInputFromForm(
  values: SettingsFormValues
): TimelineInput {
  return {
    isAutoVerifyEnabled: values.isAutoVerifyEnabled,
    sendDelayMinutes: resolvedSendDelayMinutes(values),
    followUpEnabled: values.followUpEnabled,
    followUpDelayMinutes: values.followUpDelayMinutes,
    escalationEnabled: values.escalationEnabled,
    escalationGapMinutes: values.escalationGapMinutes,
    quietHoursEnabled: values.quietHoursEnabled,
    quietHoursStart: values.quietHoursStart,
    quietHoursEnd: values.quietHoursEnd,
    autoCancelEnabled: values.autoCancelEnabled,
  }
}

/**
 * The PATCH body. Every automation field is sent, including those under a
 * checkbox that is off, so turning one back on restores the same values.
 */
export function toSettingsPayload(
  values: SettingsFormValues,
  saved?: SettingsFormValues | null
): OnboardingSettingsPayload {
  return {
    storeName: values.storeName.trim(),
    defaultLanguage: values.defaultLanguage,
    acknowledgmentEnabled: values.acknowledgmentEnabled,
    ...(values.changeRequestMode !== undefined &&
    saved?.changeRequestMode !== values.changeRequestMode
      ? { changeRequestMode: values.changeRequestMode }
      : values.changeRequestsEnabled === undefined ||
          (values.changeRequestMode !== undefined &&
            saved?.changeRequestsEnabled === values.changeRequestsEnabled)
        ? {}
        : { changeRequestsEnabled: values.changeRequestsEnabled }),
    ...(values.shippingNotificationsEnabled === undefined
      ? {}
      : {
          shippingNotificationsEnabled: values.shippingNotificationsEnabled,
          shippingFulfillmentTriggerEnabled:
            values.shippingFulfillmentTriggerEnabled !== false,
          shippingTags: [...(values.shippingTags ?? [])],
        }),
    ...(values.deposit
      ? { deposit: depositPayloadFromForm(values.deposit) }
      : {}),
    isAutoVerifyEnabled: values.isAutoVerifyEnabled,
    assumeCodWhenPaymentMissing: values.assumeCodWhenPaymentMissing,
    ...templateChoicesPayload(values),
    ...(values.codTemplateArAuto === undefined
      ? {}
      : { codTemplateArAuto: values.codTemplateArAuto }),
    sendDelayMinutes: resolvedSendDelayMinutes(values) ?? undefined,
    followUpEnabled: values.followUpEnabled,
    followUpDelayMinutes: values.followUpDelayMinutes,
    escalationEnabled: values.escalationEnabled,
    escalationDelayMinutes: escalationStoredFromGap({
      gapMinutes: values.escalationGapMinutes,
      followUpEnabled: values.followUpEnabled,
      followUpDelayMinutes: values.followUpDelayMinutes,
    }),
    autoCancelEnabled: values.autoCancelEnabled,
    autoCancelRestock: values.autoCancelRestock,
    autoCancelNotifyCustomer: values.autoCancelNotifyCustomer,
    ...(values.customerCancellationMode !== undefined &&
    values.customerCancellationMode !== saved?.customerCancellationMode
      ? { customerCancellationMode: values.customerCancellationMode }
      : {}),
    ...(values.holdRiskyOrders === undefined
      ? {}
      : { holdRiskyOrders: values.holdRiskyOrders }),
    quietHoursEnabled: values.quietHoursEnabled,
    quietHoursStart: values.quietHoursStart,
    quietHoursEnd: values.quietHoursEnd,
    timezone: values.timezone,
  }
}

/**
 * What switching the no-reply alert changes. Automatic cancellation runs on
 * it, so switching the alert off switches the cancellation off too.
 */
export function escalationTogglePatch(
  enabled: boolean
): Partial<SettingsFormValues> {
  return enabled
    ? { escalationEnabled: true }
    : { escalationEnabled: false, autoCancelEnabled: false }
}

/**
 * When an unanswered order reaches no reply, from the first message. An
 * order is canceled automatically at that moment, so it is also the deadline.
 */
export function escalationMinutesFromForm(values: SettingsFormValues): number {
  return escalationStoredFromGap({
    gapMinutes: values.escalationGapMinutes,
    followUpEnabled: values.followUpEnabled,
    followUpDelayMinutes: values.followUpDelayMinutes,
  })
}

const MESSAGE_TAB_FIELDS: ReadonlyArray<keyof OnboardingSettingsPayload> = [
  'storeName',
  'defaultLanguage',
  ...MESSAGE_LANGUAGES.flatMap((language) => [
    TEMPLATE_PAYLOAD_FIELDS[language].style,
    TEMPLATE_PAYLOAD_FIELDS[language].reminder,
  ]),
  'codTemplateArAuto',
  'acknowledgmentEnabled',
  'changeRequestsEnabled',
  'changeRequestMode',
]

/** The standalone Store tab; the embedded app has no control for it. */
const STORE_TAB_FIELDS = [
  'assumeCodWhenPaymentMissing',
] as const satisfies ReadonlyArray<keyof OnboardingSettingsPayload>

/** The embedded Shipping tab. */
const SHIPPING_TAB_FIELDS = [
  'shippingNotificationsEnabled',
  'shippingFulfillmentTriggerEnabled',
  'shippingTags',
] as const satisfies ReadonlyArray<keyof OnboardingSettingsPayload>

/** The tabs that hold form fields (the embedded Plan tab has none). */
export type SettingsEditableTab =
  | 'message'
  | 'timing'
  | 'shipping'
  | 'deposit'
  | 'store'

function tabOfField(key: string): SettingsEditableTab {
  if ((MESSAGE_TAB_FIELDS as readonly string[]).includes(key)) return 'message'
  if ((STORE_TAB_FIELDS as readonly string[]).includes(key)) return 'store'
  if ((SHIPPING_TAB_FIELDS as readonly string[]).includes(key))
    return 'shipping'
  if (key === 'deposit') return 'deposit'
  return 'timing'
}

/**
 * Payload values compare by value: a tag list is equal when its tags are, the
 * deposit block when every field is. Both are built in a fixed key order.
 */
function samePayloadValue(a: unknown, b: unknown): boolean {
  if (
    (Array.isArray(a) && Array.isArray(b)) ||
    (a !== null && b !== null && typeof a === 'object' && typeof b === 'object')
  )
    return JSON.stringify(a) === JSON.stringify(b)
  return a === b
}

/**
 * Which editable tabs differ from the saved values. Compared on the payload,
 * so a UI-only change (for example opening "custom" on the same delay) is not
 * an unsaved change, while an invalid custom value is.
 */
export function dirtyTabs(
  current: SettingsFormValues,
  saved: SettingsFormValues
): Set<SettingsEditableTab> {
  const next = toSettingsPayload(current)
  const base = toSettingsPayload(saved)
  const tabs = new Set<SettingsEditableTab>()
  const keys = new Set([...Object.keys(next), ...Object.keys(base)]) as Set<
    keyof OnboardingSettingsPayload
  >
  // An unparsable custom value drops out of the payload; count it as a change.
  if (resolvedSendDelayMinutes(current) === null) tabs.add('timing')
  for (const key of keys) {
    if (samePayloadValue(next[key], base[key])) continue
    tabs.add(tabOfField(key))
  }
  return tabs
}

export type SettingsFieldKey =
  | 'storeName'
  | 'sendDelayCustom'
  | 'quietHours'
  | 'timezone'
  | 'autoCancel'
  | 'shippingTags'
  | DepositFieldKey

export type SettingsFieldErrorCode =
  | 'required'
  | 'tooLong'
  | 'invalidDelay'
  | QuietHoursError
  | 'unsupportedTimezone'
  | 'requiresEscalation'
  | 'invalidTags'
  | DepositFieldErrorCode

export type SettingsFormErrors = Partial<
  Record<SettingsFieldKey, SettingsFieldErrorCode>
>

/** Order used to pick the first invalid field to focus after a failed save. */
export const SETTINGS_FIELD_ORDER: readonly SettingsFieldKey[] = [
  'storeName',
  'sendDelayCustom',
  'quietHours',
  'timezone',
  'autoCancel',
  'shippingTags',
  ...DEPOSIT_FIELD_ORDER,
]

export const SETTINGS_FIELD_TAB: Record<
  SettingsFieldKey,
  Exclude<SettingsTabId, 'plan'>
> = {
  storeName: 'message',
  sendDelayCustom: 'timing',
  quietHours: 'timing',
  timezone: 'timing',
  autoCancel: 'timing',
  shippingTags: 'shipping',
  ...(Object.fromEntries(
    DEPOSIT_FIELD_ORDER.map((key) => [key, 'deposit'])
  ) as Record<DepositFieldKey, 'deposit'>),
}

/** DOM ids of the inputs, so a failed save can move focus to the field. */
export const SETTINGS_FIELD_ID: Record<SettingsFieldKey, string> = {
  storeName: 'settings-store-name',
  sendDelayCustom: 'settings-send-delay-custom',
  quietHours: 'settings-quiet-hours-start',
  timezone: 'settings-quiet-hours-timezone',
  autoCancel: 'settings-auto-cancel',
  shippingTags: 'settings-shipping-tags',
  ...DEPOSIT_FIELD_ID,
}

export function validateSettingsForm(
  values: SettingsFormValues
): SettingsFormErrors {
  const errors: SettingsFormErrors = {}
  const storeName = values.storeName.trim()
  if (!storeName) errors.storeName = 'required'
  else if (storeName.length > STORE_NAME_MAX_LENGTH)
    errors.storeName = 'tooLong'

  if (values.isAutoVerifyEnabled && resolvedSendDelayMinutes(values) === null) {
    errors.sendDelayCustom = 'invalidDelay'
  }

  const quietHoursError = validateQuietHours({
    enabled: values.quietHoursEnabled,
    start: values.quietHoursStart,
    end: values.quietHoursEnd,
  })
  if (quietHoursError) errors.quietHours = quietHoursError
  if (values.autoCancelEnabled && !values.escalationEnabled)
    errors.autoCancel = 'requiresEscalation'
  if (values.deposit) Object.assign(errors, validateDepositForm(values.deposit))
  return errors
}

export function firstInvalidField(
  errors: SettingsFormErrors
): SettingsFieldKey | null {
  return SETTINGS_FIELD_ORDER.find((key) => errors[key]) ?? null
}

/**
 * Maps a server rejection's stable code to the field it concerns. Deposit
 * codes name their field, so `field` places them.
 */
export function fieldErrorFromApiCode(
  code: string | undefined,
  field?: string
): SettingsFormErrors | null {
  const deposit = depositErrorFromApi(code, field)
  if (deposit) return deposit
  switch (code) {
    case 'SETTINGS_TIMEZONE_UNSUPPORTED':
      return { timezone: 'unsupportedTimezone' }
    case 'SETTINGS_QUIET_HOURS_EMPTY_WINDOW':
      return { quietHours: 'sameStartEnd' }
    case 'SETTINGS_AUTO_CANCEL_REQUIRES_ESCALATION':
      return { autoCancel: 'requiresEscalation' }
    case 'SETTINGS_SHIPPING_TAGS_INVALID':
      return { shippingTags: 'invalidTags' }
    default:
      return null
  }
}

/**
 * When a store that never chose a zone turns quiet hours on, start from the
 * Shopify store's own zone rather than the Riyadh column default. The backend
 * already saves the store zone at install; this covers a store still on the
 * default, for example one whose shop profile synced only later. The change
 * is part of the form, so the merchant sees it before saving.
 */
export function suggestedTimezoneOnEnable(params: {
  saved: SettingsFormValues
  current: SettingsFormValues
  shopTimezone: string | null | undefined
}): string | null {
  const { saved, current, shopTimezone } = params
  if (!shopTimezone || saved.quietHoursEnabled) return null
  if (saved.timezone !== DEFAULT_TIMEZONE) return null
  if (current.timezone !== saved.timezone) return null
  return shopTimezone === current.timezone ? null : shopTimezone
}
