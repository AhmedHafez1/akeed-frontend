'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { useAppBridgeLoading } from '@/shared/hooks/useAppBridgeLoading'
import { useDelayedBoolean } from '@/shared/hooks/useDelayedBoolean'
import {
  clearEmbeddedAuthCaches,
  ensureEmbeddedInstall,
  fetchEmbeddedOnboardingState,
  getEmbeddedAuthScope,
  isCurrentEmbeddedAuthScope,
  getCachedInstallStatus,
  getCachedOnboardingStatus,
  resolveOnboardingRedirect,
  type EmbeddedOnboardingGate,
} from '@/features/onboarding'
import { createLogger } from '@/shared/lib/logger'
import { getLocaleFromPathname, withLocale } from '@/shared/lib/locale'
import { queryKeys } from '@/shared/query/keys'
import {
  recordStartupRetry,
  reportStartupFailure,
  reportStartupReady,
  startStartupStage,
} from '@/shared/lib/startup-performance'
import { SKELETON_VISIBILITY_DELAY_MS } from '@/shared/config/loading'
import {
  confirmationsListOptions,
  verificationOverviewOptions,
} from '@/features/dashboard/api/verificationQueries'
import { resolveDashboardRange } from '@/features/dashboard/domain/confirmationsUrlState'

const logger = createLogger('EmbeddedAuthGate')
/** Each step has its own timeout; these retry the whole check after a failure. */
const AUTH_GATE_RETRY_DELAYS_MS = [1_000, 3_000] as const
const AUTH_GATE_RETRIES = AUTH_GATE_RETRY_DELAYS_MS.length
const queryScopes = new WeakMap<
  QueryClient,
  ReturnType<typeof getEmbeddedAuthScope>
>()

interface EmbeddedAuthGateProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  onboardingGate?: EmbeddedOnboardingGate
}

function buildInstallAuthUrl(
  shopDomain: string,
  hostParam: string | null
): URL {
  const authUrl = new URL('/api/auth/shopify', window.location.origin)
  authUrl.searchParams.set('shop', shopDomain)
  if (hostParam) {
    authUrl.searchParams.set('host', hostParam)
  }
  return authUrl
}

/**
 * Check whether module-level caches can fully satisfy the auth gate for
 * the current page without any network requests. Used to initialise the
 * ready state so that content renders instantly on subsequent navigations.
 */
function canSatisfyFromCache(
  shopDomain: string | null,
  onboardingGate: EmbeddedOnboardingGate
): boolean {
  if (!shopDomain) return false
  if (getCachedInstallStatus(shopDomain) !== true) return false
  if (onboardingGate === 'none') return true

  const cachedOnboarding = getCachedOnboardingStatus()
  if (!cachedOnboarding) return false

  const redirect = resolveOnboardingRedirect({
    onboardingGate,
    onboardingStatus: cachedOnboarding,
  })
  return redirect === null
}

export function EmbeddedAuthGate({
  children,
  fallback = null,
  onboardingGate = 'none',
}: EmbeddedAuthGateProps) {
  const { isEmbedded, shopDomain, hostParam } = useAkeedMode()
  const router = useRouter()
  const queryClient = useQueryClient()
  const scope = getEmbeddedAuthScope()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const locale = getLocaleFromPathname(pathname ?? '')
  const search = useMemo(() => {
    const query = searchParams.toString()
    return query ? `?${query}` : ''
  }, [searchParams])

  // Initialise as ready when caches are warm — avoids skeleton flash on
  // subsequent navigations within the same embedded session.
  const [startsWarm] = useState(
    () => isEmbedded && canSatisfyFromCache(shopDomain, onboardingGate)
  )
  const [ready, setReady] = useState(() =>
    startsWarm ? { scope, onboardingGate } : null
  )
  const isEmbeddedReady =
    ready?.scope === scope && ready.onboardingGate === onboardingGate
  // Failed checks are retried; the last failure goes to the error page.
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState<unknown>(null)

  // Show native Shopify top-bar progress while auth gate is checking
  useAppBridgeLoading(isEmbedded && !isEmbeddedReady)
  // A cold open shows the skeleton from its first HTML; warm navigation keeps
  // the short delay that avoids a flash.
  const showGateFallback = useDelayedBoolean(
    isEmbedded && !isEmbeddedReady,
    SKELETON_VISIBILITY_DELAY_MS,
    !startsWarm
  )

  useEffect(() => {
    if (!isEmbedded || !shopDomain) return
    const scope = getEmbeddedAuthScope()
    if (scope.key !== JSON.stringify([shopDomain, hostParam])) return

    if (queryScopes.get(queryClient) !== scope) {
      // Query keys are shared; a different embedded identity must start empty.
      queryClient.clear()
      queryScopes.set(queryClient, scope)
    }

    let active = true
    const finish = startStartupStage('auth-gate')
    const isCurrent = () => active && isCurrentEmbeddedAuthScope(scope)

    const redirectToAuth = () => {
      const authUrl = buildInstallAuthUrl(shopDomain, hostParam)

      // In App Bridge v4, use open() to navigate out of the iframe
      // for full-page redirects (e.g. OAuth install flow).
      // Fallback to window.open for top-level navigation.
      if (window.top && window.top !== window.self) {
        window.open(authUrl.toString(), '_top')
      } else {
        window.location.href = authUrl.toString()
      }
    }

    const runChecks = async () => {
      if (!isCurrent()) return

      // Determine whether we already have a cached install confirmation.
      // When the cache is warm we skip the loading state entirely so the
      // page content stays visible while we re-validate in the background.
      const hasWarmInstallCache = getCachedInstallStatus(shopDomain) === true

      if (!hasWarmInstallCache) {
        setReady(null)
      }

      try {
        // App Bridge is resolved inside, only when the frame's token is not
        // enough, so the check starts as soon as the page runs.
        const isInstalled = await ensureEmbeddedInstall(shopDomain, null, {
          prefetchOnboarding: onboardingGate !== 'none',
        })
        if (!isCurrent()) return
        if (!isInstalled) {
          finish(false)
          redirectToAuth()
          return
        }

        if (onboardingGate !== 'none') {
          // Loading from the Shopify entry point refreshes subscription state.
          // Internal navigation can use cached onboarding completion.
          let onboardingStatus = getCachedOnboardingStatus()

          if (!onboardingStatus || onboardingGate === 'landing') {
            const response = await fetchEmbeddedOnboardingState()
            if (!isCurrent()) return
            onboardingStatus = response.state.onboardingStatus
            // Keep the full envelope: activation reads this exact query key.
            queryClient.setQueryData(queryKeys.onboarding.state(), response)
          }

          const redirectDestination = resolveOnboardingRedirect({
            onboardingGate,
            onboardingStatus,
          })

          if (
            redirectDestination === 'dashboard' ||
            (onboardingGate === 'dashboard' && !redirectDestination)
          ) {
            const dateRange = resolveDashboardRange(
              new URLSearchParams(search).get('range')
            )
            // The mounted hooks join these exact queries. Do not wait for
            // dashboard data to release the authentication gate.
            void queryClient.prefetchInfiniteQuery(
              confirmationsListOptions({ tab: 'all', dateRange, search: '' })
            )
            void queryClient.prefetchQuery(
              verificationOverviewOptions(dateRange)
            )
          }

          if (redirectDestination) {
            const destinationPath = withLocale(
              `/${redirectDestination}`,
              locale
            )
            const destinationRoute = `${destinationPath}${search}`
            const currentRoute = `${pathname ?? ''}${search}`

            if (destinationRoute !== currentRoute) {
              finish()
              router.replace(destinationRoute)
              return
            }
          }
        }

        if (isCurrent()) {
          finish()
          reportStartupReady()
          setReady({ scope, onboardingGate })
        }
      } catch (error) {
        if (!isCurrent()) return
        finish(false)
        logger.error('Failed embedded auth checks', error, {
          shopDomain,
          onboardingGate,
          attempt,
        })
        clearEmbeddedAuthCaches()
        setReady(null)
        if (attempt >= AUTH_GATE_RETRIES) {
          reportStartupFailure(error)
          setFailure(error ?? new Error('Embedded startup failed'))
          return
        }
        recordStartupRetry()
        retryTimer = window.setTimeout(
          () => setAttempt((current) => current + 1),
          AUTH_GATE_RETRY_DELAYS_MS[attempt] ?? 0
        )
      }
    }

    let retryTimer: number | undefined
    void runChecks()

    return () => {
      active = false
      window.clearTimeout(retryTimer)
    }
  }, [
    attempt,
    hostParam,
    isEmbedded,
    locale,
    onboardingGate,
    pathname,
    router,
    queryClient,
    search,
    shopDomain,
  ])

  // The nearest error page shows "Try again", which mounts a fresh gate.
  if (failure) throw failure
  if (!isEmbedded) return children
  if (!isEmbeddedReady) return showGateFallback ? fallback : null

  return children
}
