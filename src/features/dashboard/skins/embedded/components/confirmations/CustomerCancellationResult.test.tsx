import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderEmbedded } from '../embeddedTestUtils'
import { CustomerCancellationResult } from './CustomerCancellationResult'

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
      <CustomerCancellationResult result={{ status, reason }} detailed />,
      'en'
    )
    expect(screen.getByText(badge)).toBeTruthy()
    if (detail) expect(screen.getByText(detail)).toBeTruthy()
    if (status !== 'verified')
      expect(screen.queryByText('Canceled in Shopify')).toBeNull()
  }
)
