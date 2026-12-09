import type { CSSProperties, ReactNode } from 'react'
import { mirrorForRtl } from '@/features/marketing/ui/sections/howItWorks/art/mirror'
import { OrderDocument } from '@/features/marketing/ui/sections/howItWorks/art/OrderDocument'
import type { OutcomeTone } from '../outcomeTone'

function Stroke({ d, order = 0 }: { d: string; order?: number }) {
  return (
    <path
      className="otc-stroke stroke-(--otc-symbol)"
      style={{ '--otc-s': order } as CSSProperties}
      pathLength={1}
      d={d}
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Each symbol is drawn around the badge centre at 134, 104. */
const SYMBOLS: Record<OutcomeTone, ReactNode> = {
  change: (
    <>
      <Stroke d="M124 114L125.5 107L141 91.5L146.5 97L131 112.5Z" />
      <Stroke d="M137.5 95L143 100.5" order={1} />
    </>
  ),
  confirmed: <Stroke d="M122.5 104.5L130.5 112.5L146 96" />,
  canceled: (
    <>
      <Stroke d="M125 95L143 113" />
      <Stroke d="M143 95L125 113" order={1} />
    </>
  ),
  waiting: (
    <>
      <circle
        cx="134"
        cy="104"
        r="16"
        className="stroke-(--otc-symbol)"
        strokeWidth="3.5"
      />
      <path
        className="otc-hand stroke-(--otc-symbol)"
        d="M134 94.5V104L141 108.5"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
}

/**
 * The same order in each outcome, re-toned, with the status badge on the end
 * side. The symbol itself is never mirrored.
 */
export function OutcomeOrderArt({
  tone,
  isRTL,
}: {
  tone: OutcomeTone
  isRTL: boolean
}) {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="otc-rise">
        <g transform={mirrorForRtl(isRTL)}>
          <OrderDocument />
        </g>
      </g>
      <g className="otc-badge">
        <circle
          cx={isRTL ? 46 : 134}
          cy="104"
          r="26"
          className="stroke-background fill-(--otc-tone)"
          strokeWidth="4"
        />
        <g transform={isRTL ? 'translate(-88 0)' : undefined}>
          {SYMBOLS[tone]}
        </g>
      </g>
    </svg>
  )
}
