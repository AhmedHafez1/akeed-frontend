'use client'

import {
  fetchOnboardingState,
  OnboardingApiError,
} from '@/features/onboarding/api/onboardingApi'
import type {
  IntegrationOnboardingStatus,
  OnboardingStateResponse,
} from '@/features/onboarding/domain/onboarding.types'
import { resolveEmbeddedContextFromWindow } from '@/shared/lib/embedded-context'
import { primeShopifySessionToken } from '@/shared/lib/auth'
import {
  measureStartup,
  recordStartupTokenSource,
} from '@/shared/lib/startup-performance'
import { createLogger } from '@/shared/lib/logger'
import type { ShopifyGlobal } from '@/shared/types/window.model'

export type EmbeddedOnboardingGate =
  | 'none'
  | 'landing'
  | 'dashboard'
  | 'onboarding'

type EmbeddedDestination = 'dashboard' | 'onboarding'

// ---------------------------------------------------------------------------
// Module-level caches
//
// These caches survive across client-side navigations so that subsequent
// page mounts inside EmbeddedAuthGate can skip expensive network calls
// (token exchange, onboarding state fetch) and render content instantly.
// ---------------------------------------------------------------------------

interface InstallCache {
  shopDomain: string
  installed: boolean
  timestamp: number
}

interface OnboardingCache {
  status: IntegrationOnboardingStatus
  timestamp: number
}

let installCache: InstallCache | null = null
let onboardingCache: OnboardingCache | null = null

interface EmbeddedAuthScope {
  readonly key: string | null
}
const SERVER_SCOPE: EmbeddedAuthScope = { key: null }
let scope: EmbeddedAuthScope = SERVER_SCOPE
let installRequest: Promise<boolean> | null = null
let onboardingRequest: Promise<OnboardingStateResponse> | null = null
let speculativeOnboarding: Promise<OnboardingStateResponse> | null = null
let scopeAbort = new AbortController()
let onboardingAbort: AbortController | null = null
const logger = createLogger('EmbeddedAuth')

export function getEmbeddedAuthScope(): EmbeddedAuthScope {
  if (typeof window === 'undefined') return SERVER_SCOPE
  const context = resolveEmbeddedContextFromWindow(false)
  const key = context.isEmbedded
    ? JSON.stringify([context.shopDomain, context.hostParam])
    : null
  if (scope.key !== key) {
    clearEmbeddedAuthCaches()
    scope = { key }
  }
  return scope
}

export function isCurrentEmbeddedAuthScope(
  expected: EmbeddedAuthScope
): boolean {
  return expected === getEmbeddedAuthScope()
}

function assertScope(expected: EmbeddedAuthScope) {
  if (!isCurrentEmbeddedAuthScope(expected)) {
    throw new DOMException('Embedded context changed.', 'AbortError')
  }
}

/** App Bridge loads before the app's own scripts; allow a slow frame. */
const APP_BRIDGE_TIMEOUT_MS = 5_000
const SESSION_TOKEN_TIMEOUT_MS = 8_000
/** Each startup request; the gate retries the whole check after a timeout. */
const STARTUP_REQUEST_TIMEOUT_MS = 10_000
/** A token this close to expiry is not worth a request. */
const URL_TOKEN_MIN_REMAINING_MS = 10_000

function timeoutError(): DOMException {
  return new DOMException('Embedded startup step timed out.', 'TimeoutError')
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(timeoutError()), timeoutMs)
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}

function withRequestTimeout(signal: AbortSignal): AbortSignal {
  return AbortSignal.any([
    signal,
    AbortSignal.timeout(STARTUP_REQUEST_TIMEOUT_MS),
  ])
}

/** Resolves App Bridge, or null when it never appears. */
function waitForAppBridge(): Promise<ShopifyGlobal | null> {
  return new Promise((resolve) => {
    const start = Date.now()
    const check = () => {
      if (window.shopify) resolve(window.shopify)
      else if (Date.now() - start >= APP_BRIDGE_TIMEOUT_MS) resolve(null)
      else setTimeout(check, 50)
    }
    check()
  })
}

function jwtExpiryMs(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const { exp } = JSON.parse(json) as { exp?: unknown }
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

let consumedUrlToken: string | null = null

/**
 * Shopify signs a session token into the frame's address. Using it starts the
 * exchange without a round trip to Shopify Admin. Each token is tried once.
 */
function takeUrlSessionToken(): string | null {
  const token = normalizeToken(
    new URLSearchParams(window.location.search).get('id_token')
  )
  if (!token || token === consumedUrlToken) return null
  const expiresAt = jwtExpiryMs(token)
  if (!expiresAt || expiresAt - Date.now() < URL_TOKEN_MIN_REMAINING_MS)
    return null
  consumedUrlToken = token
  return token
}

function normalizeToken(value: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

/** Install status is stable — cache for 5 minutes. */
const INSTALL_CACHE_TTL_MS = 5 * 60 * 1000

/**
 * Onboarding 'completed' status is permanent — cache for 5 minutes.
 * 'pending' is never cached to avoid redirect loops after the user
 * completes onboarding.
 */
const ONBOARDING_CACHE_TTL_MS = 5 * 60 * 1000

export function getCachedInstallStatus(shopDomain: string): boolean | null {
  getEmbeddedAuthScope()
  if (
    installCache &&
    installCache.shopDomain === shopDomain &&
    Date.now() - installCache.timestamp < INSTALL_CACHE_TTL_MS
  ) {
    return installCache.installed
  }
  return null
}

export function setCachedInstallStatus(
  shopDomain: string,
  installed: boolean
): void {
  getEmbeddedAuthScope()
  installCache = { shopDomain, installed, timestamp: Date.now() }
}

export function getCachedOnboardingStatus(): IntegrationOnboardingStatus | null {
  getEmbeddedAuthScope()
  if (
    onboardingCache &&
    onboardingCache.status === 'completed' &&
    Date.now() - onboardingCache.timestamp < ONBOARDING_CACHE_TTL_MS
  ) {
    return onboardingCache.status
  }
  return null
}

export function setCachedOnboardingStatus(
  status: IntegrationOnboardingStatus
): void {
  getEmbeddedAuthScope()
  if (status === 'completed') {
    onboardingCache = { status, timestamp: Date.now() }
  }
}

export function clearEmbeddedAuthCaches(): void {
  scopeAbort.abort()
  scopeAbort = new AbortController()
  onboardingAbort?.abort()
  onboardingAbort = null
  speculativeOnboarding = null
  scope = { key: scope.key }
  installRequest = null
  onboardingRequest = null
  installCache = null
  onboardingCache = null
}

/** Share only in-flight work; successful installation keeps the existing TTL. */
export function ensureEmbeddedInstall(
  shopDomain: string,
  shopify: ShopifyGlobal | null,
  options: { prefetchOnboarding?: boolean } = {}
): Promise<boolean> {
  const expected = getEmbeddedAuthScope()
  if (
    !expected.key ||
    resolveEmbeddedContextFromWindow(false).shopDomain !== shopDomain
  )
    return Promise.reject(
      new DOMException('Missing embedded context.', 'AbortError')
    )
  if (getCachedInstallStatus(shopDomain) === true) return Promise.resolve(true)
  if (installRequest) return installRequest
  const signal = scopeAbort.signal
  const exchange = async (token: string): Promise<boolean> => {
    primeShopifySessionToken(token)
    if (
      options.prefetchOnboarding &&
      !speculativeOnboarding &&
      !getCachedOnboardingStatus()
    ) {
      const early = fetchEmbeddedOnboardingState({ speculative: true })
      speculativeOnboarding = early
      void early.catch(() => {
        if (speculativeOnboarding === early) speculativeOnboarding = null
      })
    }
    const result = await measureStartup(
      'token-exchange',
      () => performTokenExchange(token, withRequestTimeout(signal)),
      Boolean
    )
    assertScope(expected)
    return result
  }
  const attempt = async (
    run: () => Promise<boolean>,
    source: 'url' | 'app-bridge'
  ): Promise<boolean> => {
    try {
      return await run()
    } catch (error) {
      assertScope(expected)
      logger.warn('Token exchange failed, trying the next session source', {
        source,
        errorName:
          error instanceof Error || error instanceof DOMException
            ? error.name
            : 'UnknownError',
      })
      return false
    }
  }
  const request = (async () => {
    let installed = false
    // The frame's own token first: it needs no round trip to Shopify Admin.
    const urlToken = takeUrlSessionToken()
    if (urlToken) {
      recordStartupTokenSource('url')
      installed = await attempt(() => exchange(urlToken), 'url')
    }
    if (!installed) {
      installed = await attempt(async () => {
        const bridge = shopify ?? (await waitForAppBridge())
        assertScope(expected)
        if (!bridge) return false
        const token = await measureStartup('session-token', () =>
          withTimeout(bridge.idToken(), SESSION_TOKEN_TIMEOUT_MS)
        )
        assertScope(expected)
        if (!token) return false
        recordStartupTokenSource('app-bridge')
        return exchange(token)
      }, 'app-bridge')
    }
    if (!installed) {
      installed = await measureStartup(
        'install-check',
        () => checkEmbeddedInstall(shopDomain, withRequestTimeout(signal)),
        Boolean
      )
      assertScope(expected)
    }
    if (installed) setCachedInstallStatus(shopDomain, true)
    else {
      speculativeOnboarding = null
      onboardingRequest = null
      onboardingCache = null
      onboardingAbort?.abort()
    }
    return installed
  })()
  installRequest = request
  // Attach cleanup to both outcomes without creating an unhandled rejected promise.
  const cleanup = () => {
    if (installRequest === request) installRequest = null
  }
  void request.then(cleanup, cleanup)
  return request
}

/**
 * Maps onboarding status to the canonical embedded destination route.
 */
function resolveEmbeddedDestination(
  onboardingStatus: IntegrationOnboardingStatus
): EmbeddedDestination {
  return onboardingStatus === 'pending' ? 'onboarding' : 'dashboard'
}

/**
 * Resolves whether the current page should redirect based on gate mode.
 * Returns the destination route when a redirect is required, otherwise null.
 */
export function resolveOnboardingRedirect(params: {
  onboardingGate: EmbeddedOnboardingGate
  onboardingStatus: IntegrationOnboardingStatus
}): EmbeddedDestination | null {
  const destination = resolveEmbeddedDestination(params.onboardingStatus)

  if (params.onboardingGate === 'landing') {
    return destination
  }

  if (
    params.onboardingGate === 'dashboard' &&
    params.onboardingStatus === 'pending'
  ) {
    return 'onboarding'
  }

  if (
    params.onboardingGate === 'onboarding' &&
    params.onboardingStatus === 'completed'
  ) {
    return 'dashboard'
  }

  return null
}

/**
 * Exchange a Shopify session token for an offline access token.
 *
 * This is the primary install path for embedded apps running App Bridge v4.
 * It both checks install status AND performs first-install without
 * redirecting out of the iframe.
 *
 * @returns `true` when the shop is installed (or was just installed).
 *          `false` when the exchange failed (caller should fall back to the
 *          install check).
 */
export async function performTokenExchange(
  sessionToken: string,
  signal?: AbortSignal
): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/shopify/token-exchange', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify({ sessionToken }),
      cache: 'no-store',
    })

    if (!response.ok) return false

    const data = (await response.json()) as { installed?: boolean }
    return Boolean(data.installed)
  } catch {
    return false
  }
}

/**
 * Checks backend install status for the current Shopify shop.
 * Returns true only when the endpoint confirms the app is installed.
 */
export async function checkEmbeddedInstall(
  shopDomain: string,
  signal?: AbortSignal
): Promise<boolean> {
  const checkUrl = `/api/auth/shopify/check?shop=${encodeURIComponent(shopDomain)}`
  const response = await fetch(checkUrl, {
    method: 'GET',
    signal,
    credentials: 'include',
    headers: {
      accept: 'application/json',
    },
    cache: 'no-store',
  })

  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || !contentType.includes('application/json')) {
    return false
  }

  const data = (await response.json()) as { installed?: boolean }
  return Boolean(data.installed)
}

/**
 * Identifies onboarding fetch errors that are likely transient and worth retrying.
 */
function isRetryableOnboardingError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return true
  }
  // 5xx here is usually the dev proxy failing while the backend restarts.
  if (error instanceof OnboardingApiError && error.status >= 500) {
    return true
  }

  const message =
    error instanceof Error ? error.message.toLowerCase().trim() : ''

  return (
    message.includes('invalid or expired token') ||
    message.includes('invalid shopify session token') ||
    message.includes('missing authorization token')
  )
}

/**
 * Fetches onboarding status with a short bounded retry strategy to handle
 * token/session timing races during embedded app initialization.
 */
async function fetchOnboardingStateWithRetry(
  expected: EmbeddedAuthScope,
  signal: AbortSignal
): Promise<OnboardingStateResponse> {
  const maxAttempts = 3

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    assertScope(expected)
    try {
      const response = await measureStartup('onboarding-request', () =>
        fetchOnboardingState(withRequestTimeout(signal))
      )
      assertScope(expected)
      return response
    } catch (error) {
      assertScope(expected)
      if (attempt === maxAttempts || !isRetryableOnboardingError(error)) {
        throw error
      }

      await new Promise((resolve) => setTimeout(resolve, 350 * attempt))
    }
  }

  throw new Error('Unable to resolve onboarding state')
}

export function fetchEmbeddedOnboardingState(
  options: { speculative?: boolean } = {}
): Promise<OnboardingStateResponse> {
  const expected = getEmbeddedAuthScope()
  if (!expected.key)
    return Promise.reject(
      new DOMException('Missing embedded context.', 'AbortError')
    )
  // Retain a fast speculative response until the confirmed-install gate
  // consumes its full envelope. Ordinary reads still retain only in-flight work.
  const early = !options.speculative ? speculativeOnboarding : null
  if (!early && onboardingRequest) return onboardingRequest
  if (early) speculativeOnboarding = null
  if (!early) onboardingAbort = new AbortController()
  const signal = AbortSignal.any([scopeAbort.signal, onboardingAbort!.signal])
  const request = (
    early ?? fetchOnboardingStateWithRetry(expected, signal)
  ).then((response) => {
    assertScope(expected)
    signal.throwIfAborted()
    if (!options.speculative)
      setCachedOnboardingStatus(response.state.onboardingStatus)
    return response
  })
  onboardingRequest = request
  const cleanup = () => {
    if (onboardingRequest === request) onboardingRequest = null
  }
  void request.then(cleanup, cleanup)
  return request
}
