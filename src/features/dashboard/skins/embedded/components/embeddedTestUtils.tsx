import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { AppProvider } from '@shopify/polaris'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import enTranslations from '@shopify/polaris/locales/en.json'
import { NextIntlClientProvider } from 'next-intl'
import { testLocale } from '../../../../../../test/vitest/setup'
import ar from '../../../../../../public/messages/ar.json'
import en from '../../../../../../public/messages/en.json'

/**
 * Renders an embedded component the way the app does, in one locale, with a
 * fresh query client: details hooks such as the deposit's use react-query.
 */
export function renderEmbedded(ui: ReactElement, lang: 'ar' | 'en' = 'ar') {
  testLocale.current = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.lang = lang
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <NextIntlClientProvider
      locale={lang}
      messages={lang === 'ar' ? ar : en}
      timeZone="UTC"
    >
      <QueryClientProvider client={client}>
        <AppProvider i18n={enTranslations}>{ui}</AppProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  )
}
