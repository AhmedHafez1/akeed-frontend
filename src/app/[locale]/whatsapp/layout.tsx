import type { ReactNode } from 'react'
import { ScopedIntlProvider } from '@/shared/layout/ScopedIntlProvider'
import { noIndexMetadata } from '@/shared/lib/seo'

export const metadata = noIndexMetadata

export default function WhatsappRoutesLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <ScopedIntlProvider scopes={['whatsappConnect']}>
      {children}
    </ScopedIntlProvider>
  )
}
