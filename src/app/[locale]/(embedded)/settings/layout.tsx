import type { ReactNode } from 'react'
import { ScopedIntlProvider } from '@/shared/layout/ScopedIntlProvider'

/** The store connection and WhatsApp number tabs. */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <ScopedIntlProvider scopes={['storeConnect', 'whatsappConnect']}>
      {children}
    </ScopedIntlProvider>
  )
}
