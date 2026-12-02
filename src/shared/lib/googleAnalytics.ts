/**
 * Browser-side Google Analytics events. The tag is loaded once by
 * `MarketingScripts` (standalone only); this is a no-op when it is absent, so
 * embedded mode, ad blockers and tests need no special casing.
 */
export function trackGoogleEvent(
  name: string,
  params: Record<string, string> = {}
): void {
  if (typeof window === 'undefined') return
  window.gtag?.('event', name, params)
}
