import Image from 'next/image'
import type { ReactNode } from 'react'
import { StorefrontArt } from './StorefrontArt'

const LOGO_DIR = '/images/landing/logos'

/** Official brand files by source id. Sizes follow each file's own padding. */
const BRAND_MARKS: Record<string, ReactNode> = {
  shopify: (
    <Image
      src={`${LOGO_DIR}/shopify_icon_1.png`}
      alt=""
      width={1428}
      height={1183}
      unoptimized
      draggable={false}
      className="h-12.5 w-auto sm:h-17"
    />
  ),
  woocommerce: (
    // The file has wide transparent margins around the mark.
    <Image
      src={`${LOGO_DIR}/woo.png`}
      alt=""
      width={3000}
      height={2000}
      unoptimized
      draggable={false}
      className="h-auto w-13 scale-[1.32] sm:w-18"
    />
  ),
  easyorders: (
    // The source file is the full wordmark; its navy lettering would vanish on
    // the dark theme, so only its icon shows.
    <span
      dir="ltr"
      className="block h-10.5 w-[2.21rem] overflow-hidden sm:h-14.5 sm:w-[3.05rem]"
    >
      <Image
        src={`${LOGO_DIR}/easy-order.png`}
        alt=""
        width={561}
        height={117}
        unoptimized
        draggable={false}
        className="h-10.5 w-auto max-w-none sm:h-14.5"
      />
    </span>
  ),
}

/**
 * The large mark of an integration tile. Any id without a brand file is the
 * route with no connected store. Decorative: the name is written beside it.
 */
export function IntegrationMark({ sourceId }: { sourceId: string }) {
  return (
    <span
      aria-hidden="true"
      data-source-mark={sourceId}
      className="flex h-13 items-center justify-center sm:h-18"
    >
      {BRAND_MARKS[sourceId] ?? <StorefrontArt />}
    </span>
  )
}
