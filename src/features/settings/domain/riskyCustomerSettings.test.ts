import { describe, expect, it } from 'vitest'
import { settingsResponseFixture } from '../testing/settingsFixture'
import { depositFormFromView, depositPayloadFromForm } from './depositSettings'
import type { DepositSettingsView } from './depositSettings'
import { formFromSettings, toSettingsPayload } from './settingsForm'

function formFor(state: Parameters<typeof settingsResponseFixture>[0] = {}) {
  const response = settingsResponseFixture(state)
  return formFromSettings(response.state, response.template)
}

describe('Hold orders from Risky customers', () => {
  it('round-trips the switch', () => {
    const form = formFor({ state: { holdRiskyOrders: true } })
    expect(form.holdRiskyOrders).toBe(true)
    expect(
      toSettingsPayload({ ...form, holdRiskyOrders: false })
    ).toMatchObject({ holdRiskyOrders: false })
  })

  it('never sends it while the backend does not offer it', () => {
    const form = formFor()
    expect(form.holdRiskyOrders).toBeUndefined()
    expect(toSettingsPayload(form)).not.toHaveProperty('holdRiskyOrders')
  })
})

describe('Ask for a deposit from', () => {
  const view: DepositSettingsView = {
    currency: 'EGP',
    enabled: true,
    amountType: 'fixed',
    amountValue: 100,
    minimumOrderTotal: null,
    accountHolderName: 'Akeed',
    instapayUrl: null,
    walletNumber: '01000000000',
    note: null,
    overdueHours: 24,
    sendReplies: true,
    autoCancelUnpaid: false,
    autoCancelRestock: true,
    autoCancelNotifyCustomer: false,
    discountOrder: false,
  }

  it('reads an older API as every order', () => {
    expect(depositFormFromView(view).appliesTo).toBe('all')
  })

  it('round-trips Risky customers only', () => {
    const form = depositFormFromView({ ...view, appliesTo: 'risky_only' })
    expect(form.appliesTo).toBe('risky_only')
    expect(depositPayloadFromForm(form).appliesTo).toBe('risky_only')
  })
})
