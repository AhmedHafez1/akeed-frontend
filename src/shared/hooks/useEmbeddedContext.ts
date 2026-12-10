'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  readPersistedEmbeddedContextSnapshot,
  resolveEmbeddedContextFromSearch,
  type EmbeddedContext,
} from '@/shared/lib/embedded-context'

const subscribe = () => () => undefined
const serverSnapshot = () => null

/**
 * The Shopify frame context of the current page.
 *
 * The URL decides on the server and in the first client render. A frame
 * reloaded without its Shopify parameters is recognised from session storage
 * only after hydration, so both renders match.
 */
export function useEmbeddedContext(): EmbeddedContext {
  const searchParams = useSearchParams()
  const persisted = useSyncExternalStore(
    subscribe,
    readPersistedEmbeddedContextSnapshot,
    serverSnapshot
  )
  return useMemo(
    () => resolveEmbeddedContextFromSearch(searchParams, true, persisted),
    [searchParams, persisted]
  )
}
