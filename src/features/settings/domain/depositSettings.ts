import type { OnboardingDepositSettingsPayload } from '@/features/onboarding'

/**
 * The Deposit tab's form. The backend sends the settings in whole units of
 * the store currency (EGP 150.50 is `150.5`) and takes them back the same
 * way; a percentage is a whole number.
 */

export const DEPOSIT_OVERDUE_HOURS = [6, 12, 24, 48] as const
export type DepositOverdueHours = (typeof DEPOSIT_OVERDUE_HOURS)[number]
export type DepositAmountType = 'fixed' | 'percent'
/** Who is asked for a deposit: every order, or Risky customers only. */
export type DepositAppliesTo = 'all' | 'risky_only'

/** Mirrors the backend limits in `deposit-settings.policy.ts`. */
export const DEPOSIT_HOLDER_MAX_LENGTH = 60
export const DEPOSIT_WALLET_MAX_LENGTH = 20
export const DEPOSIT_NOTE_MAX_LENGTH = 200
export const DEPOSIT_PERCENT_MIN = 1
export const DEPOSIT_PERCENT_MAX = 90

/** `GET /api/settings` → `deposit`: present only while the store is offered deposits. */
export interface DepositSettingsView {
  currency: string
  enabled: boolean
  amountType: DepositAmountType | null
  amountValue: number | null
  minimumOrderTotal: number | null
  accountHolderName: string | null
  instapayUrl: string | null
  walletNumber: string | null
  note: string | null
  overdueHours: DepositOverdueHours
  sendReplies: boolean
  autoCancelUnpaid: boolean
  autoCancelRestock: boolean
  autoCancelNotifyCustomer: boolean
  discountOrder: boolean
  /** Absent on older APIs, read as every order. */
  appliesTo?: DepositAppliesTo
}

/** What the PATCH and the preview send. An absent field keeps its saved value. */
export type DepositSettingsPayload = OnboardingDepositSettingsPayload

/** The form keeps typed text, so a half-typed amount is not lost. */
export interface DepositFormValues {
  enabled: boolean
  amountType: DepositAmountType
  amountValue: string
  minimumOrderTotal: string
  accountHolderName: string
  instapayUrl: string
  walletNumber: string
  note: string
  overdueHours: DepositOverdueHours
  sendReplies: boolean
  autoCancelUnpaid: boolean
  autoCancelRestock: boolean
  autoCancelNotifyCustomer: boolean
  discountOrder: boolean
  appliesTo: DepositAppliesTo
}

export function depositFormFromView(
  view: DepositSettingsView
): DepositFormValues {
  const number = (value: number | null) => (value === null ? '' : String(value))
  return {
    enabled: view.enabled,
    amountType: view.amountType ?? 'fixed',
    amountValue: number(view.amountValue),
    minimumOrderTotal: number(view.minimumOrderTotal),
    accountHolderName: view.accountHolderName ?? '',
    instapayUrl: view.instapayUrl ?? '',
    walletNumber: view.walletNumber ?? '',
    note: view.note ?? '',
    overdueHours: view.overdueHours,
    sendReplies: view.sendReplies,
    autoCancelUnpaid: view.autoCancelUnpaid,
    autoCancelRestock: view.autoCancelRestock,
    autoCancelNotifyCustomer: view.autoCancelNotifyCustomer,
    discountOrder: view.discountOrder,
    appliesTo: view.appliesTo ?? 'all',
  }
}

const ARABIC_INDIC_ZERO = 0x0660
const EASTERN_ARABIC_INDIC_ZERO = 0x06f0

/**
 * A typed amount as a number: Arabic-Indic digits and a decimal comma are
 * accepted, as an Arabic or Urdu keyboard types them. Null when empty,
 * NaN when it is not a number.
 */
export function parseDepositNumber(text: string): number | null {
  const western = Array.from(text.trim())
    .map((char) => {
      const code = char.charCodeAt(0)
      if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9)
        return String(code - ARABIC_INDIC_ZERO)
      if (
        code >= EASTERN_ARABIC_INDIC_ZERO &&
        code <= EASTERN_ARABIC_INDIC_ZERO + 9
      )
        return String(code - EASTERN_ARABIC_INDIC_ZERO)
      // Arabic decimal separator and a plain comma.
      if (code === 0x066b || char === ',') return '.'
      return char
    })
    .join('')
  if (!western) return null
  return /^\d+(\.\d+)?$/.test(western) ? Number(western) : Number.NaN
}

function textOrNull(value: string): string | null {
  const text = value.trim()
  return text ? text : null
}

/**
 * The deposit block of the save. The amount is sent only once there is one:
 * an empty amount on a store that never set one keeps the server's null.
 */
export function depositPayloadFromForm(
  form: DepositFormValues
): DepositSettingsPayload {
  const amount = parseDepositNumber(form.amountValue)
  const minimum = parseDepositNumber(form.minimumOrderTotal)
  return {
    enabled: form.enabled,
    ...(amount === null
      ? {}
      : {
          amountType: form.amountType,
          // NaN is not JSON; null makes the server name the field.
          amountValue: Number.isFinite(amount) ? amount : null,
        }),
    minimumOrderTotal:
      minimum !== null && Number.isFinite(minimum) ? minimum : null,
    accountHolderName: textOrNull(form.accountHolderName),
    instapayUrl: textOrNull(form.instapayUrl),
    walletNumber: textOrNull(form.walletNumber),
    note: textOrNull(form.note),
    overdueHours: form.overdueHours,
    sendReplies: form.sendReplies,
    autoCancelUnpaid: form.autoCancelUnpaid,
    autoCancelRestock: form.autoCancelRestock,
    autoCancelNotifyCustomer: form.autoCancelNotifyCustomer,
    discountOrder: form.discountOrder,
    appliesTo: form.appliesTo,
  }
}

export type DepositFieldKey =
  | 'depositAmount'
  | 'depositMinimum'
  | 'depositHolder'
  | 'depositPayee'
  | 'depositInstapay'
  | 'depositWallet'
  | 'depositNote'
  | 'depositOther'

export type DepositFieldErrorCode =
  | 'depositAmountRequired'
  | 'depositAmountInvalid'
  | 'depositPercentInvalid'
  | 'depositMinimumInvalid'
  | 'depositHolderRequired'
  | 'depositHolderTooLong'
  | 'depositPayeeRequired'
  | 'depositLinkInvalid'
  | 'depositWalletInvalid'
  | 'depositNoteInvalid'
  | 'depositInvalid'

export type DepositFormErrors = Partial<
  Record<DepositFieldKey, DepositFieldErrorCode>
>

export const DEPOSIT_FIELD_ORDER: readonly DepositFieldKey[] = [
  'depositAmount',
  'depositMinimum',
  'depositHolder',
  'depositPayee',
  'depositInstapay',
  'depositWallet',
  'depositNote',
  'depositOther',
]

export const DEPOSIT_FIELD_ID: Record<DepositFieldKey, string> = {
  depositAmount: 'settings-deposit-amount',
  depositMinimum: 'settings-deposit-minimum',
  depositHolder: 'settings-deposit-holder',
  depositPayee: 'settings-deposit-instapay',
  depositInstapay: 'settings-deposit-instapay',
  depositWallet: 'settings-deposit-wallet',
  depositNote: 'settings-deposit-note',
  depositOther: 'settings-deposit-enabled',
}

/** Which form field each form key edits, to clear its error on change. */
export const DEPOSIT_FIELD_INPUTS: Record<
  DepositFieldKey,
  ReadonlyArray<keyof DepositFormValues>
> = {
  depositAmount: ['amountType', 'amountValue'],
  depositMinimum: ['minimumOrderTotal'],
  depositHolder: ['accountHolderName'],
  depositPayee: ['instapayUrl', 'walletNumber'],
  depositInstapay: ['instapayUrl'],
  depositWallet: ['walletNumber'],
  depositNote: ['note'],
  depositOther: [
    'enabled',
    'overdueHours',
    'sendReplies',
    'autoCancelUnpaid',
    'autoCancelRestock',
    'autoCancelNotifyCustomer',
    'discountOrder',
  ],
}

/**
 * The checks the server makes that a merchant can fix while typing. The
 * InstaPay host list and the link-in-note rule stay on the server, which
 * names the field.
 */
export function validateDepositForm(
  form: DepositFormValues
): DepositFormErrors {
  const errors: DepositFormErrors = {}
  const amount = parseDepositNumber(form.amountValue)
  if (amount === null) {
    if (form.enabled) errors.depositAmount = 'depositAmountRequired'
  } else if (form.amountType === 'percent') {
    if (
      !Number.isInteger(amount) ||
      amount < DEPOSIT_PERCENT_MIN ||
      amount > DEPOSIT_PERCENT_MAX
    )
      errors.depositAmount = 'depositPercentInvalid'
  } else if (!Number.isFinite(amount) || amount <= 0) {
    errors.depositAmount = 'depositAmountInvalid'
  }

  const minimum = parseDepositNumber(form.minimumOrderTotal)
  if (minimum !== null && (!Number.isFinite(minimum) || minimum < 0))
    errors.depositMinimum = 'depositMinimumInvalid'

  const holder = form.accountHolderName.trim()
  if (holder.length > DEPOSIT_HOLDER_MAX_LENGTH)
    errors.depositHolder = 'depositHolderTooLong'
  else if (form.enabled && !holder)
    errors.depositHolder = 'depositHolderRequired'

  const wallet = form.walletNumber.trim().replace(/[\s-]/g, '')
  if (
    wallet &&
    (!/^\+?\d+$/.test(wallet) || wallet.length > DEPOSIT_WALLET_MAX_LENGTH)
  )
    errors.depositWallet = 'depositWalletInvalid'

  const link = form.instapayUrl.trim()
  if (link && !link.toLowerCase().startsWith('https://'))
    errors.depositInstapay = 'depositLinkInvalid'

  if (form.enabled && !link && !wallet)
    errors.depositPayee = 'depositPayeeRequired'

  if (form.note.trim().length > DEPOSIT_NOTE_MAX_LENGTH)
    errors.depositNote = 'depositNoteInvalid'
  return errors
}

const SERVER_FIELD_KEYS: Partial<Record<string, DepositFieldKey>> = {
  amountType: 'depositAmount',
  amountValue: 'depositAmount',
  minimumOrderTotal: 'depositMinimum',
  accountHolderName: 'depositHolder',
  payee: 'depositPayee',
  instapayUrl: 'depositInstapay',
  walletNumber: 'depositWallet',
  note: 'depositNote',
}

const INVALID_BY_KEY: Record<DepositFieldKey, DepositFieldErrorCode> = {
  depositAmount: 'depositAmountInvalid',
  depositMinimum: 'depositMinimumInvalid',
  depositHolder: 'depositHolderTooLong',
  depositPayee: 'depositPayeeRequired',
  depositInstapay: 'depositLinkInvalid',
  depositWallet: 'depositWalletInvalid',
  depositNote: 'depositNoteInvalid',
  depositOther: 'depositInvalid',
}

/** A coded deposit rejection, placed on the field the server names. */
export function depositErrorFromApi(
  code: string | undefined,
  field: string | undefined
): DepositFormErrors | null {
  if (!code?.startsWith('SETTINGS_DEPOSIT_')) return null
  if (code === 'SETTINGS_DEPOSIT_UNAVAILABLE') return null
  const key = (field && SERVER_FIELD_KEYS[field]) || 'depositOther'
  switch (code) {
    case 'SETTINGS_DEPOSIT_PAYEE_REQUIRED':
      return {
        [key]:
          key === 'depositHolder'
            ? 'depositHolderRequired'
            : 'depositPayeeRequired',
      }
    case 'SETTINGS_DEPOSIT_LINK_INVALID':
      return { [key]: 'depositLinkInvalid' }
    case 'SETTINGS_DEPOSIT_AMOUNT_INVALID':
      return { [key]: INVALID_BY_KEY[key] }
    case 'SETTINGS_DEPOSIT_INVALID':
      return { [key]: INVALID_BY_KEY[key] }
    default:
      return null
  }
}
