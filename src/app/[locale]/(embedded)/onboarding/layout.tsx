import type { ReactNode } from 'react'
import { ScopedIntlProvider } from '@/shared/layout/ScopedIntlProvider'

/** The standalone and connected-store setup flows. */
export default function OnboardingLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <ScopedIntlProvider scopes={['storeConnect', 'standaloneOnboarding']}>
      {children}
    </ScopedIntlProvider>
  )
}
