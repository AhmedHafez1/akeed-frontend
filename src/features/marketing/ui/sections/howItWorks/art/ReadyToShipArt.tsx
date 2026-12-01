/** A sealed parcel with the confirmation badge: ready to ship. */
export function ReadyToShipArt() {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="hiw-rise">
        <g strokeWidth="5" strokeLinejoin="round">
          <path
            d="M86 15L134 39L86 63L38 39Z"
            className="fill-(--art-box-top) stroke-(--art-box-top)"
          />
          <path
            d="M38 39L86 63V129L38 105Z"
            className="fill-(--art-box-left) stroke-(--art-box-left)"
          />
          <path
            d="M134 39L86 63V129L134 105Z"
            className="fill-(--art-box-right) stroke-(--art-box-right)"
          />
        </g>
        <path
          d="M54 31L69 23.5L117 47.5L102 55Z"
          className="fill-(--art-tape)"
        />
        <path
          d="M102 55L117 47.5V68L112 65.5L107 73L102 70.5Z"
          className="fill-(--art-tape-side)"
        />
        <path
          d="M47 70L71 82V102L47 90Z"
          className="fill-(--art-box-label) stroke-(--art-box-label)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M51.5 79L66 86.2M51.5 86L61 90.8"
          className="stroke-(--art-box-label-line)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
      <g className="hiw-badge">
        <circle
          cx="134"
          cy="104"
          r="26"
          className="fill-primary stroke-canvas"
          strokeWidth="4"
        />
        <path
          className="hiw-check stroke-primary-foreground"
          pathLength={1}
          d="M122.5 104.5L130.5 112.5L146 96"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
