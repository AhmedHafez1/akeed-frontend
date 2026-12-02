import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import type { StartRoute } from '@/shared/config/commerceSources'
import { getShopifyAppStoreListingUrl } from '@/shared/lib/shopify-auth'
import Sources from './Sources'

const SHOPIFY: StartRoute = { id: 'shopify', kind: 'external' }
const WOOCOMMERCE: StartRoute = { id: 'woocommerce', kind: 'signup' }
const EASYORDERS: StartRoute = { id: 'easyorders', kind: 'signup' }
const STANDALONE: StartRoute = { id: 'standalone', kind: 'signup' }
const ALL = [SHOPIFY, WOOCOMMERCE, EASYORDERS, STANDALONE]

const tiles = () =>
  Array.from(document.querySelectorAll<HTMLAnchorElement>('#sources a'))

describe('Sources', () => {
  it.each([
    [
      'en',
      'However you sell, Akeed works with you.',
      'Without a connected store',
    ],
    ['ar', 'أياً كان متجرك، أكيد معك.', 'بدون متجر مربوط'],
  ] as const)(
    'shows one tile per start route in %s, each a single link',
    (locale, heading, standaloneTitle) => {
      renderMarketing(<Sources routes={ALL} />, locale)

      expect(screen.getByRole('heading', { name: heading })).toBeTruthy()
      expect(
        screen
          .getAllByRole('heading', { level: 3 })
          .map((title) => title.textContent)
      ).toEqual(['Shopify', 'WooCommerce', 'EasyOrders', standaloneTitle])
      expect(tiles().map((tile) => tile.getAttribute('href'))).toEqual([
        getShopifyAppStoreListingUrl(locale),
        `/${locale}/signup?source=woocommerce`,
        `/${locale}/signup?source=easyorders`,
        `/${locale}/signup?source=standalone`,
      ])
      expect(document.querySelector('#sources a a, #sources a button')).toBe(
        null
      )
    }
  )

  it('describes WooCommerce and EasyOrders in the same words', () => {
    renderMarketing(<Sources routes={ALL} />, 'en')

    const [, wooCommerce, easyOrders] = tiles()
    const words = (tile: HTMLAnchorElement) =>
      tile.textContent?.replace(tile.querySelector('h3')?.textContent ?? '', '')
    expect(words(wooCommerce)).toBe(
      'Create your account and connect your store with ease.Connect your store'
    )
    expect(words(easyOrders)).toBe(words(wooCommerce))
  })

  it('leaves out a store whose switch is off', () => {
    renderMarketing(
      <Sources routes={[SHOPIFY, EASYORDERS, STANDALONE]} />,
      'en'
    )

    expect(tiles()).toHaveLength(3)
    expect(screen.queryByText('WooCommerce')).toBeNull()
  })

  it('states once where each route is billed', () => {
    renderMarketing(<Sources routes={ALL} />, 'en')

    expect(
      screen.getByText('Plan and billing inside Shopify').closest('a')
    ).toBeNull()
    expect(screen.getAllByText('Akeed account, pay as you go')).toHaveLength(1)
  })

  it('names the other ways to add orders on the no-store tile only', () => {
    renderMarketing(<Sources routes={ALL} />, 'en')

    const [shopify, wooCommerce, , standalone] = tiles()
    for (const words of ['import a file', 'use the API', 'Facebook']) {
      expect(standalone.textContent).toContain(words)
      expect(shopify.textContent).not.toContain(words)
      expect(wooCommerce.textContent).not.toContain(words)
    }
  })
})
