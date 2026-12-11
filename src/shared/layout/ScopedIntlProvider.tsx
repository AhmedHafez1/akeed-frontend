import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { pickMessages, type MessageScope } from '@/shared/lib/messageScopes'

/**
 * Adds message groups the root provider leaves out, for the routes that use
 * them. A nested provider replaces the root one, so it sends the root
 * messages too.
 */
export async function ScopedIntlProvider({
  scopes,
  children,
}: {
  scopes: readonly MessageScope[]
  children: ReactNode
}) {
  const messages = await getMessages()
  return (
    <NextIntlClientProvider messages={pickMessages(messages, scopes)}>
      {children}
    </NextIntlClientProvider>
  )
}
