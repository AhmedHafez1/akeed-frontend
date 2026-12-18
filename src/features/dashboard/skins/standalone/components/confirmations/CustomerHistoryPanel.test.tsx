import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderStandalone } from '../shared/standaloneTestUtils'
import { CustomerHistoryPanel } from './CustomerHistoryPanel'
import { CustomerRecordBadge } from './confirmationCells'

const history = (
  other_orders: number,
  confirmed: number,
  canceled: number,
  no_reply: number,
  other_stores = 0
) => ({ other_orders, confirmed, canceled, no_reply, other_stores })

describe('CustomerHistoryPanel', () => {
  it('shows the verdict, the counts and the other Akeed stores', () => {
    renderStandalone(
      <CustomerHistoryPanel history={history(7, 3, 2, 2, 2)} />,
      'en'
    )
    expect(screen.getByText('High risk')).toBeTruthy()
    expect(
      screen.getByRole('region', { name: 'Customer history' }).textContent
    ).toContain('Confirmed 3 of 7 other orders')
    expect(screen.getByText('Canceled').closest('div')?.textContent).toBe(
      'Canceled2'
    )
    expect(
      screen.getByText('Includes orders at 2 other Akeed stores')
    ).toBeTruthy()
  })

  it('leaves out the store line for this store only, in Arabic', () => {
    renderStandalone(<CustomerHistoryPanel history={history(6, 5, 1, 0)} />)
    expect(screen.getByText('موثوق')).toBeTruthy()
    expect(screen.queryByText(/أكيد$/)).toBeNull()
  })

  it('gives a new and a returning customer a short line instead', () => {
    const { unmount } = renderStandalone(
      <CustomerHistoryPanel history={history(0, 0, 0, 0)} />,
      'en'
    )
    expect(
      screen.getByText('No other orders from this number yet.')
    ).toBeTruthy()
    unmount()
    renderStandalone(
      <CustomerHistoryPanel history={history(2, 0, 0, 0)} />,
      'en'
    )
    expect(screen.getByText('Returning customer')).toBeTruthy()
    expect(screen.getByText('2 other orders, none answered yet.')).toBeTruthy()
  })
})

describe('CustomerRecordBadge', () => {
  it('marks only high risk and trusted customers', () => {
    const { container, unmount } = renderStandalone(
      <CustomerRecordBadge history={history(1, 1, 0, 0)} />,
      'en'
    )
    expect(container.textContent).toBe('')
    unmount()
    renderStandalone(
      <CustomerRecordBadge history={history(3, 2, 1, 0)} />,
      'en'
    )
    expect(
      screen.getByText('Trusted').closest('[title]')?.getAttribute('title')
    ).toBe('Confirmed 2 of 3 other orders')
  })
})
