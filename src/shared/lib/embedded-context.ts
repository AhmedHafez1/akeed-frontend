'use client'

export interface EmbeddedContext {
  shopDomain: string | null
  hostParam: string | null
  isEmbedded: boolean
}

const EMBEDDED_CONTEXT_STORAGE_KEY = 'akeed:embedded-context'

function normalizeValue(value: string | null): string | null {
  if (!value) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function isInIframe(): boolean {
  if (typeof window === 'undefined') return false

  try {
    return window.top !== window.self
  } catch {
    return true
  }
}

function persistEmbeddedContext(shopDomain: string, hostParam: string): void {
  if (typeof window === 'undefined') return

  const payload = JSON.stringify({ shopDomain, hostParam })
  window.sessionStorage.setItem(EMBEDDED_CONTEXT_STORAGE_KEY, payload)
}

function readPersistedEmbeddedContext(): {
  shopDomain: string
  hostParam: string
} | null {
  if (typeof window === 'undefined') return null
  return parsePersistedEmbeddedContext(
    window.sessionStorage.getItem(EMBEDDED_CONTEXT_STORAGE_KEY)
  )
}

function parsePersistedEmbeddedContext(raw: string | null): {
  shopDomain: string
  hostParam: string
} | null {
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as {
      shopDomain?: string
      hostParam?: string
    }

    const shopDomain = normalizeValue(parsed.shopDomain ?? null)
    const hostParam = normalizeValue(parsed.hostParam ?? null)
    if (!shopDomain || !hostParam) return null

    return { shopDomain, hostParam }
  } catch {
    return null
  }
}

function resolveFromSearchParams(searchParams: URLSearchParams): {
  shopDomain: string | null
  hostParam: string | null
} {
  return {
    shopDomain: normalizeValue(searchParams.get('shop')),
    hostParam: normalizeValue(searchParams.get('host')),
  }
}

/**
 * The persisted context of a Shopify frame, as a stable string for
 * `useSyncExternalStore`. Null outside a frame and on the server.
 */
export function readPersistedEmbeddedContextSnapshot(): string | null {
  if (!isInIframe()) return null
  return window.sessionStorage.getItem(EMBEDDED_CONTEXT_STORAGE_KEY)
}

export function resolveEmbeddedContextFromSearch(
  searchParams: URLSearchParams,
  persist = true,
  persistedSnapshot?: string | null
): EmbeddedContext {
  const fromUrl = resolveFromSearchParams(searchParams)
  if (fromUrl.shopDomain && fromUrl.hostParam) {
    if (persist) persistEmbeddedContext(fromUrl.shopDomain, fromUrl.hostParam)
    return {
      shopDomain: fromUrl.shopDomain,
      hostParam: fromUrl.hostParam,
      isEmbedded: true,
    }
  }

  const useSnapshot = persistedSnapshot !== undefined
  if (useSnapshot || isInIframe()) {
    const persisted = useSnapshot
      ? parsePersistedEmbeddedContext(persistedSnapshot)
      : readPersistedEmbeddedContext()
    if (persisted) {
      return {
        shopDomain: persisted.shopDomain,
        hostParam: persisted.hostParam,
        isEmbedded: true,
      }
    }
  }

  return {
    shopDomain: null,
    hostParam: null,
    isEmbedded: false,
  }
}

export function resolveEmbeddedContextFromWindow(
  persist = true
): EmbeddedContext {
  if (typeof window === 'undefined') {
    return {
      shopDomain: null,
      hostParam: null,
      isEmbedded: false,
    }
  }

  const searchParams = new URLSearchParams(window.location.search)
  return resolveEmbeddedContextFromSearch(searchParams, persist)
}
