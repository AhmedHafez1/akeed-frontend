import type { ReactNode } from 'react'
import { ScopedIntlProvider } from '@/shared/layout/ScopedIntlProvider'
import { noIndexMetadata } from '@/shared/lib/seo'

export const metadata = noIndexMetadata

export default function VerificationsRoutesLayout({
  children,
}: {
  children: ReactNode
}) {
  // The import dialog opens from this page.
  return (
    <ScopedIntlProvider scopes={['imports']}>{children}</ScopedIntlProvider>
  )
}
