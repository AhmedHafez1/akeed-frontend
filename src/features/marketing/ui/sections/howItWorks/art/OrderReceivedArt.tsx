import type { CSSProperties } from 'react'
import { mirrorForRtl } from './mirror'

/** Text lines of the order: vertical position and width. */
const LINES = [
  { y: 72, width: 76 },
  { y: 89, width: 60 },
  { y: 106, width: 44 },
] as const

/** A new order: a document with a generic cart, marked as just arrived. */
export function OrderReceivedArt({ isRTL }: { isRTL: boolean }) {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="hiw-rise">
        <g transform={mirrorForRtl(isRTL)}>
          <path
            d="M50 10H116L142 36V122Q142 134 130 134H50Q38 134 38 122V22Q38 10 50 10Z"
            className="fill-(--art-paper) stroke-(--art-paper-edge)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M116 10V28Q116 36 124 36H142Z"
            className="fill-(--art-paper-fold)"
          />
          <path
            d="M51 29H57.5L63.5 50.5H79"
            className="stroke-(--art-paper-mark)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M61.5 34H84.5L80.5 45.5H64.8Z"
            className="fill-(--art-paper-mark) stroke-(--art-paper-mark)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle
            cx="65.5"
            cy="58"
            r="3.4"
            className="fill-(--art-paper-mark)"
          />
          <circle
            cx="77.5"
            cy="58"
            r="3.4"
            className="fill-(--art-paper-mark)"
          />
          {LINES.map(({ y, width }, index) => (
            <rect
              key={y}
              className="hiw-line fill-(--art-paper-line)"
              style={{ '--hiw-i': index } as CSSProperties}
              x="52"
              y={y}
              width={width}
              height="7.5"
              rx="3.75"
            />
          ))}
          <circle
            className="hiw-ping stroke-primary"
            cx="139"
            cy="14"
            r="8.5"
            strokeWidth="1.5"
            opacity="0"
          />
          <circle
            className="hiw-dot fill-primary stroke-canvas"
            cx="139"
            cy="14"
            r="8.5"
            strokeWidth="3"
          />
        </g>
      </g>
    </svg>
  )
}
