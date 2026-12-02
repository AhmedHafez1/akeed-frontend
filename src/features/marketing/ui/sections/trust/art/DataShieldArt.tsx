const SHIELD = 'M90 12 138 29V68C138 99 118 120 90 132 62 120 42 99 42 68V29Z'

/** A shield with a second one behind it for depth, and a lock that settles in. */
export function DataShieldArt() {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="trs-enter">
        <path
          d={SHIELD}
          transform="translate(12 5) rotate(5 90 72)"
          className="fill-(--trs-back)"
        />
        <path
          d={SHIELD}
          className="fill-(--art-bubble) stroke-(--art-bubble-edge)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </g>
      <g className="trs-lock">
        <path
          d="M77 68V57a13 13 0 0 1 26 0v11"
          className="stroke-primary"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <rect
          x="68"
          y="66"
          width="44"
          height="35"
          rx="9"
          className="fill-primary"
        />
        <circle cx="90" cy="80" r="5" className="fill-primary-foreground" />
        <path
          d="M90 82v8"
          className="stroke-primary-foreground"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}
