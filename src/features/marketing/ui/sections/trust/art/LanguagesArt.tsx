const BACK_SHEET =
  'M92 52h78q16 0 16 16v44q0 12-9 15l4 14q1 4-3 2l-19-14H92q-16 0-16-16V68q0-16 16-16Z'
const FRONT_SHEET =
  'M32 10h82q16 0 16 16v48q0 16-16 16H48L28 105q-4 2-3-2l4-15q-13-3-13-14V26q0-16 16-16Z'

/**
 * Two overlapping messages, one per script, with the Arabic one in front. The
 * sheets mirror for right-to-left; the letters never do.
 */
export function LanguagesArt({ isRTL }: { isRTL: boolean }) {
  const mirror = isRTL ? 'matrix(-1 0 0 1 200 0)' : undefined

  return (
    <svg viewBox="0 0 200 150" fill="none" focusable="false">
      <g className="trs-enter">
        <path
          transform={mirror}
          d={BACK_SHEET}
          className="fill-(--trs-back) stroke-(--art-bubble-edge)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <text
          x={isRTL ? 60 : 140}
          y="103"
          textAnchor="middle"
          fontSize="40"
          fontWeight="700"
          className="fill-(--art-bubble-mark)"
        >
          A
        </text>
      </g>
      <g className="trs-front">
        <path
          transform={mirror}
          d={FRONT_SHEET}
          className="fill-primary stroke-background"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <text
          x={isRTL ? 126 : 74}
          y="64"
          textAnchor="middle"
          fontSize="50"
          fontWeight="700"
          className="fill-primary-foreground"
        >
          ع
        </text>
      </g>
    </svg>
  )
}
