import { describe, expect, it } from 'vitest'
import {
  depositErrorFromApi,
  depositFormFromView,
  depositPayloadFromForm,
  parseDepositNumber,
  validateDepositForm,
  type DepositFormValues,
  type DepositSettingsView,
} from './depositSettings'

const view: DepositSettingsView = {
  currency: 'EGP',
  enabled: true,
  amountType: 'fixed',
  amountValue: 150.5,
  minimumOrderTotal: null,
  accountHolderName: 'Synthetic Store',
  instapayUrl: 'https://ipn.eg/S/synthetic/instapay/0000',
  walletNumber: null,
  note: null,
  overdueHours: 24,
  sendReplies: true,
  autoCancelUnpaid: false,
  autoCancelRestock: false,
  autoCancelNotifyCustomer: false,
  discountOrder: true,
}

function form(overrides: Partial<DepositFormValues> = {}): DepositFormValues {
  return { ...depositFormFromView(view), ...overrides }
}

describe('parseDepositNumber', () => {
  it('reads Western, Arabic-Indic and Eastern Arabic-Indic digits', () => {
    expect(parseDepositNumber('150')).toBe(150)
    const arabic = [0x0661, 0x0665, 0x0660].map((c) => String.fromCharCode(c))
    expect(parseDepositNumber(arabic.join(''))).toBe(150)
    const urdu = [0x06f2, 0x06f5].map((c) => String.fromCharCode(c))
    expect(parseDepositNumber(urdu.join(''))).toBe(25)
  })

  it('takes a decimal comma or the Arabic separator', () => {
    expect(parseDepositNumber('150,5')).toBe(150.5)
    expect(parseDepositNumber('150' + String.fromCharCode(0x066b) + '5')).toBe(
      150.5
    )
  })

  it('is null when empty and NaN when it is not a number', () => {
    expect(parseDepositNumber('  ')).toBeNull()
    expect(parseDepositNumber('12a')).toBeNaN()
    expect(parseDepositNumber('-5')).toBeNaN()
  })
})

describe('depositFormFromView', () => {
  it('keeps typed text and defaults an unset amount type to fixed', () => {
    const values = depositFormFromView({
      ...view,
      amountType: null,
      amountValue: null,
      accountHolderName: null,
      instapayUrl: null,
    })
    expect(values).toMatchObject({
      amountType: 'fixed',
      amountValue: '',
      accountHolderName: '',
      instapayUrl: '',
    })
  })
})

describe('depositPayloadFromForm', () => {
  it('sends whole units and trimmed text, with empty text as null', () => {
    expect(
      depositPayloadFromForm(
        form({ amountValue: ' 150,5 ', note: '  ', walletNumber: ' 0100 ' })
      )
    ).toMatchObject({
      amountType: 'fixed',
      amountValue: 150.5,
      note: null,
      walletNumber: '0100',
      minimumOrderTotal: null,
    })
  })

  it('leaves the amount out while none is typed, keeping the saved null', () => {
    const payload = depositPayloadFromForm(
      form({ enabled: false, amountValue: '' })
    )
    expect(payload).not.toHaveProperty('amountType')
    expect(payload).not.toHaveProperty('amountValue')
  })

  it('sends a non-number amount as null so the server names the field', () => {
    expect(depositPayloadFromForm(form({ amountValue: 'abc' }))).toMatchObject({
      amountValue: null,
    })
  })
})

describe('validateDepositForm', () => {
  it('accepts a complete form', () => {
    expect(validateDepositForm(form())).toEqual({})
  })

  it('asks for the amount, holder and a payee only while switched on', () => {
    const empty = form({
      amountValue: '',
      accountHolderName: '',
      instapayUrl: '',
    })
    expect(validateDepositForm(empty)).toEqual({
      depositAmount: 'depositAmountRequired',
      depositHolder: 'depositHolderRequired',
      depositPayee: 'depositPayeeRequired',
    })
    expect(validateDepositForm({ ...empty, enabled: false })).toEqual({})
  })

  it('takes a whole percentage from 1 to 90', () => {
    const percent = (amountValue: string) =>
      validateDepositForm(form({ amountType: 'percent', amountValue }))
    expect(percent('30')).toEqual({})
    expect(percent('0')).toEqual({ depositAmount: 'depositPercentInvalid' })
    expect(percent('91')).toEqual({ depositAmount: 'depositPercentInvalid' })
    expect(percent('12.5')).toEqual({ depositAmount: 'depositPercentInvalid' })
  })

  it('names each field it can check while typing', () => {
    expect(
      validateDepositForm(
        form({
          amountValue: '0',
          minimumOrderTotal: 'x',
          accountHolderName: 'a'.repeat(61),
          instapayUrl: 'http://ipn.eg/x',
          walletNumber: '01-00 abc',
          note: 'n'.repeat(201),
        })
      )
    ).toEqual({
      depositAmount: 'depositAmountInvalid',
      depositMinimum: 'depositMinimumInvalid',
      depositHolder: 'depositHolderTooLong',
      depositInstapay: 'depositLinkInvalid',
      depositWallet: 'depositWalletInvalid',
      depositNote: 'depositNoteInvalid',
    })
  })
})

describe('depositErrorFromApi', () => {
  it('places a coded rejection on the field the server names', () => {
    expect(
      depositErrorFromApi('SETTINGS_DEPOSIT_LINK_INVALID', 'instapayUrl')
    ).toEqual({ depositInstapay: 'depositLinkInvalid' })
    expect(
      depositErrorFromApi(
        'SETTINGS_DEPOSIT_PAYEE_REQUIRED',
        'accountHolderName'
      )
    ).toEqual({ depositHolder: 'depositHolderRequired' })
    expect(
      depositErrorFromApi('SETTINGS_DEPOSIT_PAYEE_REQUIRED', 'payee')
    ).toEqual({ depositPayee: 'depositPayeeRequired' })
    expect(
      depositErrorFromApi('SETTINGS_DEPOSIT_AMOUNT_INVALID', 'amountValue')
    ).toEqual({ depositAmount: 'depositAmountInvalid' })
    expect(depositErrorFromApi('SETTINGS_DEPOSIT_INVALID', undefined)).toEqual({
      depositOther: 'depositInvalid',
    })
  })

  it('leaves other codes and an unavailable store to the page', () => {
    expect(depositErrorFromApi('SETTINGS_DEPOSIT_UNAVAILABLE', undefined)).toBe(
      null
    )
    expect(depositErrorFromApi('SETTINGS_INVALID', 'note')).toBeNull()
    expect(depositErrorFromApi(undefined, undefined)).toBeNull()
  })
})
