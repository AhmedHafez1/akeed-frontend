/**
 * The official Shopify bag, unaltered, on a soft floor shadow. It only fades
 * in: a brand mark does not move, and nothing is drawn onto it.
 */
export function ShopifyBagArt() {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="trs-fade">
        <ellipse
          cx="90"
          cy="131"
          rx="46"
          ry="5"
          className="fill-(--trs-floor)"
        />
        <image
          href="/images/landing/logos/shopify_icon_1.png"
          x="21"
          y="12"
          width="138"
          height="114.3"
        />
      </g>
    </svg>
  )
}
