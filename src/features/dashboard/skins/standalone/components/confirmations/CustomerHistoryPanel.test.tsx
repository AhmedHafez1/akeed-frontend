import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderStandalone } from '../shared/standaloneTestUtils'
import { CustomerHistoryPanel } from './CustomerHistoryPanel'
import { CustomerNameCell } from './confirmationCells'

const history = { confirmed: 7, refused: 2, no_reply: 3, other_stores: 2 }
describe('customer history', () => {
  it.each([
    [
      'en',
      'Risky',
      'Confirmed 7 of 12 orders',
      'Includes orders at 2 other Akeed stores',
    ],
    [
      'ar',
      'غير ملتزم',
      'أكّد 7 من 12 طلبًا',
      'يشمل طلبات في متجرين آخرين على أكيد',
    ],
  ] as const)(
    'matches the name badge title and details in %s',
    (locale, label, headline, stores) => {
      renderStandalone(
        <>
          <CustomerNameCell name="Maya" history={history} />
          <CustomerHistoryPanel history={history} />
        </>,
        locale
      )
      const badge = screen.getByText(label).closest('[title]')
      expect(badge?.getAttribute('title')).toBe([headline, stores].join('\n'))
      expect(badge?.querySelector('svg')).toBeNull()
      expect(badge?.classList.contains('bg-ak-warning-soft')).toBe(true)
      expect(screen.getByText(headline)).toBeTruthy()
      expect(screen.getByText(stores)).toBeTruthy()
    }
  )
  it('shows the trusted label with the success tone and no store line', () => {
    renderStandalone(
      <CustomerNameCell
        name="Maya"
        history={{ confirmed: 3, refused: 1, no_reply: 0, other_stores: 0 }}
      />,
      'en'
    )
    const badge = screen.getByText('Trusted').closest('[title]')
    expect(badge?.getAttribute('title')).toBe('Confirmed 3 of 4 orders')
    expect(badge?.querySelector('svg')).toBeNull()
    expect(badge?.classList.contains('bg-brand-soft')).toBe(true)
  })
  it('shows a single outcome only in details', () => {
    const one = { confirmed: 1, refused: 0, no_reply: 0, other_stores: 0 }
    renderStandalone(
      <>
        <CustomerNameCell name="Maya" history={one} />
        <CustomerHistoryPanel history={one} />
      </>,
      'en'
    )
    expect(screen.getByText('Confirmed 1 of 1 order')).toBeTruthy()
    expect(screen.queryByText(/Trusted|Risky|Includes/)).toBeNull()
  })
})
