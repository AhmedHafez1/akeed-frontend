import { describe, expect, it } from 'vitest'
import {
  DEV_META_PIXEL_ID,
  PRODUCTION_META_PIXEL_ID,
  resolveMetaPixelId,
} from './metaPixel'

describe('resolveMetaPixelId', () => {
  it('uses the configured Pixel wherever it is set', () => {
    expect(resolveMetaPixelId(' 123 ')).toBe('123')
    expect(resolveMetaPixelId(PRODUCTION_META_PIXEL_ID)).toBe(
      PRODUCTION_META_PIXEL_ID
    )
  })

  it.each([undefined, '', '  '])(
    'falls back to the dev Pixel when it is %j',
    (configured) => {
      expect(resolveMetaPixelId(configured)).toBe(DEV_META_PIXEL_ID)
    }
  )
})
