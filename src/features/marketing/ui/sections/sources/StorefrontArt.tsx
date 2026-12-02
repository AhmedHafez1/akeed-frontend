/** A small storefront: the mark of the route with no connected store. */
export function StorefrontArt() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      focusable="false"
      className="size-12.5 sm:size-17"
    >
      <path
        d="M12 30v21a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4V30"
        className="fill-(--art-paper) stroke-(--art-paper-edge)"
        strokeWidth="2.5"
      />
      <path d="M13 9h38l7 15H6Z" className="fill-primary" />
      <path
        d="M6 24h13a6.5 6.5 0 0 1-13 0ZM32 24h13a6.5 6.5 0 0 1-13 0Z"
        className="fill-primary"
      />
      <path
        d="M19 24h13a6.5 6.5 0 0 1-13 0ZM45 24h13a6.5 6.5 0 0 1-13 0Z"
        className="fill-(--art-bubble-line)"
      />
      <rect
        x="19"
        y="38"
        width="12"
        height="17"
        rx="2"
        className="fill-(--art-paper-mark)"
      />
      <rect
        x="36"
        y="38"
        width="10"
        height="9"
        rx="2"
        className="fill-(--art-paper-line)"
      />
    </svg>
  )
}
