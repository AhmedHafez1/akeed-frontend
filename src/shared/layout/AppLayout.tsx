'use client'

import { type ReactNode, Suspense } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { isWhatsappConnectRoute } from '@/shared/lib/locale'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { useStartupPerformance } from '@/shared/hooks/useStartupPerformance'
import { QueryProvider } from '@/shared/query/QueryProvider'
import { StandaloneLayout } from './StandaloneLayout'

// A separate chunk keeps Polaris out of standalone pages. It is rendered on
// the server, so a Shopify frame shows the page skeleton in its first HTML.
const EmbeddedLayout = dynamic(() =>
  import('./EmbeddedLayout').then((mod) => mod.EmbeddedLayout)
)

/**
 * AppLayout - Adaptive Layout Component
 *
 * Automatically adapts the UI based on runtime mode:
 *
 * EMBEDDED MODE (Shopify):
 * - Uses Shopify Polaris Frame
 * - Hides custom sidebar/header
 * - Feels native to Shopify Admin
 *
 * STANDALONE MODE (SaaS):
 * - Uses custom Akeed sidebar/header
 * - Standard Next.js routing
 * - Full SaaS experience
 */

interface AppLayoutProps {
  children: ReactNode
}

function AppLayoutInner({ children }: AppLayoutProps) {
  const mode = useAkeedMode()
  useStartupPerformance(mode)
  const { isEmbedded } = mode
  const pathname = usePathname()

  // Opened top-level from Shopify too, where Polaris and App Bridge do not
  // apply: it always takes the standalone frame.
  if (isEmbedded && !isWhatsappConnectRoute(pathname)) {
    return <EmbeddedLayout>{children}</EmbeddedLayout>
  }

  return <StandaloneLayout>{children}</StandaloneLayout>
}

/**
 * Export with Suspense boundary for useSearchParams
 */
export function AppLayout({ children }: AppLayoutProps) {
  return (
    <QueryProvider>
      <Suspense fallback={null}>
        <AppLayoutInner>{children}</AppLayoutInner>
      </Suspense>
    </QueryProvider>
  )
}
