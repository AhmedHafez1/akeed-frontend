import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { getLocaleDirection } from '@/shared/lib/locale'
import { noIndexMetadata } from '@/shared/lib/seo'
import { fontVariables } from '@/shared/theme/fonts'
import { themeInitScript } from '@/shared/theme'
import '../../../globals.css'

type RouteParams = { params: Promise<{ locale: string }> }

export async function generateMetadata({
  params,
}: RouteParams): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'customerOrderEditor' })
  return { ...noIndexMetadata, title: t('title'), referrer: 'no-referrer' }
}

export default async function CustomerOrderEditLayout({
  children,
  params,
}: RouteParams & { children: ReactNode }) {
  const { locale } = await params
  const { customerOrderEditor } = await getMessages({ locale })
  return (
    <html
      lang={locale}
      dir={getLocaleDirection(locale)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${fontVariables} font-sans`}>
        <NextIntlClientProvider
          locale={locale}
          messages={{ customerOrderEditor }}
        >
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
