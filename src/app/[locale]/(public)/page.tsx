/**
 * Root Page - Mode-aware landing.
 *
 * - Embedded: sends merchants to onboarding (if pending) or dashboard.
 * - Standalone: renders the marketing homepage.
 */

import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { HomePage } from '@/features/marketing'
import { getPublicStats } from '@/features/marketing/api/publicStats.server'
import { EmbeddedAuthGate } from '@/shared/auth/EmbeddedAuthGate'
import { faqs } from '@/features/marketing/config/site'
import { getPublicPriceValues } from '@/features/marketing/domain/publicPrices'
import type { Locale } from '@/i18n'
import {
  CREDIT_CURRENCY,
  CREDIT_MESSAGE_PRICE_MINOR,
} from '@/shared/config/pricing'
import {
  createPublicPageMetadata,
  getCanonicalUrl,
  getOrganizationSchema,
  siteName,
} from '@/shared/lib/seo'
import { JsonLd } from '@/shared/ui/JsonLd'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata' })

  const title = t('title')

  return {
    ...createPublicPageMetadata({
      locale: locale as Locale,
      title,
      description: t('description'),
    }),
    // Already carries the brand, so it skips the layout's `%s | Akeed`.
    title: { absolute: title },
  }
}

async function getHomeStructuredData(locale: Locale) {
  const metadata = await getTranslations({ locale, namespace: 'metadata' })
  const pricing = await getTranslations({
    locale,
    namespace: 'pricing_credits',
  })
  const faq = await getTranslations({ locale, namespace: 'faq' })

  // One WhatsApp message from Akeed's number, the unit the product is sold in.
  const unitPrice = (CREDIT_MESSAGE_PRICE_MINOR / 100).toFixed(2)
  const prices = getPublicPriceValues(locale)

  const softwareApplication = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: siteName,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: getCanonicalUrl(locale),
    description: metadata('description'),
    /*
     * Metered, not a subscription: the product is priced per message, so a flat
     * Offer would misdescribe it. Standalone accounts are
     * self-serve, so it is available now.
     */
    offers: {
      '@type': 'Offer',
      price: unitPrice,
      priceCurrency: CREDIT_CURRENCY,
      availability: 'https://schema.org/InStock',
      description: pricing('unit_price_note', { price: prices.akeed }),
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: unitPrice,
        priceCurrency: CREDIT_CURRENCY,
        unitText: pricing('unit_text'),
      },
    },
  }

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ key }) => ({
      '@type': 'Question',
      name: faq(`${key}.question`),
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq(`${key}.answer`, prices),
      },
    })),
  }

  return [softwareApplication, getOrganizationSchema(locale), faqPage]
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const [structuredData, stats] = await Promise.all([
    getHomeStructuredData(locale as Locale),
    getPublicStats(),
  ])

  return (
    <>
      {structuredData.map((data) => (
        <JsonLd key={data['@type'] as string} data={data} />
      ))}
      <EmbeddedAuthGate onboardingGate="landing">
        <HomePage
          processedOrdersTotal={stats?.processedOrdersTotal}
          statsAsOf={stats?.statsAsOf}
          activeStoresTotal={stats?.activeStoresTotal}
        />
      </EmbeddedAuthGate>
    </>
  )
}
