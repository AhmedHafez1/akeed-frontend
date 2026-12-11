'use client'

import { Suspense, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { EmbeddedAuthGate } from '@/shared/auth/EmbeddedAuthGate'
import {
  loadDashboardEmbeddedShellSkeleton,
  loadMainEmbeddedSkin,
  preloadMainEmbedded,
  resolveMainTab,
} from '@/features/dashboard/lazy'

// Each mode loads only its own code. The skeleton is rendered on the server
// in a Shopify frame, so it is in the first HTML.
const DashboardEmbeddedShellSkeleton = dynamic(() =>
  loadDashboardEmbeddedShellSkeleton().then(
    (mod) => mod.DashboardEmbeddedShellSkeleton
  )
)
const MainEmbeddedSkin = dynamic(() =>
  loadMainEmbeddedSkin().then((mod) => mod.MainEmbeddedSkin)
)
const StandaloneDashboardContent = dynamic(() =>
  import('./StandaloneDashboardContent').then(
    (mod) => mod.StandaloneDashboardContent
  )
)

export default function DashboardPage() {
  const { isEmbedded } = useAkeedMode()
  // The loading screen matches the view that opens, so it does not change
  // shape when the session is ready.
  const tab = resolveMainTab(useSearchParams().get('tab'))

  // Fetch the embedded page while the session is set up.
  useEffect(() => {
    if (isEmbedded) preloadMainEmbedded(tab)
  }, [isEmbedded, tab])

  const skeleton = (
    <DashboardEmbeddedShellSkeleton
      variant={tab === 'metrics' ? 'stats' : 'confirmations'}
    />
  )
  return (
    <EmbeddedAuthGate fallback={skeleton} onboardingGate="dashboard">
      {isEmbedded ? (
        <Suspense fallback={skeleton}>
          <MainEmbeddedSkin />
        </Suspense>
      ) : (
        <StandaloneDashboardContent />
      )}
    </EmbeddedAuthGate>
  )
}
