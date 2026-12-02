import type { OutcomeTone } from './outcomeTone'

/** From one point to the middle of each third of the width. */
const BRANCHES: ReadonlyArray<{ tone: OutcomeTone; d: string }> = [
  { tone: 'confirmed', d: 'M300 0C300 44 100 28 100 72' },
  { tone: 'canceled', d: 'M300 0V72' },
  { tone: 'waiting', d: 'M300 0C300 44 500 28 500 72' },
]

/**
 * The three curves of the side-by-side tree. Drawn left to right; the
 * stylesheet flips the whole drawing for right-to-left.
 */
export function OutcomeFan() {
  return (
    <svg
      className="otc-fan hidden md:block"
      viewBox="0 0 600 72"
      preserveAspectRatio="none"
      fill="none"
      focusable="false"
      aria-hidden
    >
      <defs>
        {BRANCHES.map(({ tone }) => (
          <linearGradient
            key={tone}
            id={`otc-fan-${tone}`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2="72"
          >
            <stop offset="0.15" style={{ stopColor: 'var(--otc-line)' }} />
            <stop offset="1" style={{ stopColor: `var(--otc-${tone})` }} />
          </linearGradient>
        ))}
      </defs>
      {BRANCHES.map(({ tone, d }) => (
        <path
          key={tone}
          d={d}
          stroke={`url(#otc-fan-${tone})`}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
