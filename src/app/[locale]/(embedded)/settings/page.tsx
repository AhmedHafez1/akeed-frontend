'use client'

import { Suspense, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { EmbeddedAuthGate } from '@/shared/auth/EmbeddedAuthGate'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import {
  loadSettingsEmbeddedPage,
  loadSettingsEmbeddedSkeleton,
  loadSettingsStandalonePage,
  loadSettingsStandaloneSkeleton,
} from '@/features/settings/lazy'

// Each mode loads only its own code. The skeletons are rendered on the
// server, so they are in the first HTML.
const SettingsEmbeddedSkeleton = dynamic(() =>
  loadSettingsEmbeddedSkeleton().then((mod) => mod.SettingsEmbeddedSkeleton)
)
const SettingsStandaloneSkeleton = dynamic(() =>
  loadSettingsStandaloneSkeleton().then((mod) => mod.SettingsStandaloneSkeleton)
)
const SettingsEmbeddedPage = dynamic(() =>
  loadSettingsEmbeddedPage().then((mod) => mod.SettingsEmbeddedPage)
)
const SettingsStandalonePage = dynamic(() =>
  loadSettingsStandalonePage().then((mod) => mod.SettingsStandalonePage)
)

export default function SettingsPage() {
  const { isEmbedded } = useAkeedMode()
  const t = useTranslations('settings.embedded')
  const skeleton = isEmbedded ? (
    <SettingsEmbeddedSkeleton title={t('title')} />
  ) : (
    <SettingsStandaloneSkeleton />
  )

  // Fetch the page while the session is set up.
  useEffect(() => {
    void (isEmbedded
      ? loadSettingsEmbeddedPage()
      : loadSettingsStandalonePage())
  }, [isEmbedded])

  return (
    <EmbeddedAuthGate fallback={skeleton} onboardingGate="dashboard">
      <Suspense fallback={skeleton}>
        {isEmbedded ? <SettingsEmbeddedPage /> : <SettingsStandalonePage />}
      </Suspense>
    </EmbeddedAuthGate>
  )
}
