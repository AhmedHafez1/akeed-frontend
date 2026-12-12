import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderEmbedded } from '../embeddedTestUtils'
import { ShopifyCancellationResult } from './ShopifyCancellationResult'

it.each([
  ['pending', null, 'Cancellation pending', null],
  ['verified', null, 'Canceled in Shopify', null],
  [
    'failed',
    'paid',
    'Couldn’t cancel in Shopify',
    'Shopify marked the order as paid.',
  ],
  [
    'stopped',
    'setting_changed',
    'Tag only',
    'The setting changed before Akeed sent the cancellation request.',
  ],
] as const)(
  'renders %s in the embedded confirmation details',
  (status, reason, badge, detail) => {
    renderEmbedded(
      <ShopifyCancellationResult
        verification={{
          platform: 'shopify',
          status: 'canceled',
          cancellation_source: 'customer',
          customer_cancellation: { status, reason },
        }}
        detailed
      />,
      'en'
    )
    expect(screen.getByText(badge)).toBeTruthy()
    if (detail) expect(screen.getByText(detail)).toBeTruthy()
    if (status !== 'verified')
      expect(screen.queryByText('Canceled in Shopify')).toBeNull()
  }
)

it('shows verified Shopify cancellation in details for an automatic no-reply cancellation', () => {
  renderEmbedded(
    <ShopifyCancellationResult
      verification={{
        platform: 'shopify',
        status: 'canceled',
        cancellation_source: 'automatic_no_reply',
        cancellation_operation: { status: 'applied' },
      }}
      detailed
    />,
    'ar'
  )
  expect(screen.getByText('الإلغاء في Shopify')).toBeTruthy()
  expect(screen.getByText('أُلغي في Shopify')).toBeTruthy()
})
