'use client'

import { useEmbeddedContext } from '@/shared/hooks/useEmbeddedContext'
import { Suspense } from 'react'

const appBridgeApiKey =
  process.env.NEXT_PUBLIC_SHOPIFY_API_KEY || process.env.SHOPIFY_API_KEY || ''

function ShopifyAppBridgeScriptInner() {
  const { isEmbedded } = useEmbeddedContext()

  if (!appBridgeApiKey || !isEmbedded) {
    return null
  }

  return (
    // eslint-disable-next-line @next/next/no-sync-scripts
    <script
      id="shopify-app-bridge"
      src="https://cdn.shopify.com/shopifycloud/app-bridge.js"
      data-api-key={appBridgeApiKey}
    />
  )
}

/**
 * Loads Shopify App Bridge only when running in embedded mode.
 * This avoids blocking script execution for standalone pages.
 */
export function ShopifyAppBridgeScript() {
  return (
    <Suspense fallback={null}>
      <ShopifyAppBridgeScriptInner />
    </Suspense>
  )
}
