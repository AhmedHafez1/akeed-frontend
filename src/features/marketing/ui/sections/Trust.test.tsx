import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import { getShopifyAppStoreListingUrl } from '@/shared/lib/shopify-auth'
import Trust from './Trust'

const headings = () =>
  screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)

describe('Trust', () => {
  it.each([
    [
      'en',
      'Confirm orders with confidence.',
      [
        'Official WhatsApp',
        'Shopify App Store',
        'Protected data',
        'Arabic first. Global by design.',
      ],
    ],
    [
      'ar',
      'أكّد طلباتك بثقة.',
      [
        'واتساب الرسمي',
        'Shopify App Store',
        'بيانات محمية',
        'عربي أولاً. وعالمي أيضاً.',
      ],
    ],
  ] as const)(
    'states three pillars and the languages in %s',
    (locale, heading, expected) => {
      renderMarketing(<Trust />, locale)

      expect(
        screen.getByRole('heading', { level: 2, name: heading })
      ).toBeTruthy()
      expect(headings()).toEqual(expected)
    }
  )

  it('names every interface language in its own words', () => {
    renderMarketing(<Trust />, 'en')

    const list = screen.getByRole('list', { name: 'Supported languages' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => [item.getAttribute('lang'), item.textContent])
    ).toEqual([
      ['ar', 'العربية'],
      ['en', 'English'],
      ['ur', 'اردو'],
      ['es', 'Español'],
      ['fr', 'Français'],
      ['tr', 'Türkçe'],
    ])
  })

  it('links only to the listing and the privacy policy', () => {
    renderMarketing(<Trust />, 'en')

    const listing = screen.getByRole('link', { name: 'View the listing' })
    const privacy = screen.getByRole('link', { name: 'Privacy Policy' })
    expect(screen.getAllByRole('link')).toEqual([listing, privacy])
    expect(listing.getAttribute('href')).toBe(
      getShopifyAppStoreListingUrl('en')
    )
    // Reading the listing is not an install click.
    expect(listing.getAttribute('data-install-tracking')).toBe('off')
    expect(privacy.getAttribute('href')).toBe('/en/privacy')
  })
})
