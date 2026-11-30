/** "Akeed Pixel": the ads account's production dataset. */
export const PRODUCTION_META_PIXEL_ID = '2079384036148209'
/** "Akeed - Dev": localhost and preview traffic, kept out of the ad data. */
export const DEV_META_PIXEL_ID = '999653349077771'

/**
 * `NEXT_PUBLIC_META_PIXEL_ID` wins; the production build sets it. Unset, the
 * dev Pixel is used, so a forgotten variable on a laptop or a test build never
 * pollutes the data the ads optimise on.
 */
export function resolveMetaPixelId(configured: string | undefined): string {
  return configured?.trim() || DEV_META_PIXEL_ID
}

export const META_PIXEL_ID = resolveMetaPixelId(
  process.env.NEXT_PUBLIC_META_PIXEL_ID
)
