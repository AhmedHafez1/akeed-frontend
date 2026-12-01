import type { CSSProperties } from 'react'
import { mirrorForRtl } from './mirror'

/** The mark's width in the art box, and its distance from the start edge. */
const MARK = { size: 36, inset: 26 } as const

function Check() {
  return (
    <svg viewBox="0 0 16 16" fill="none" focusable="false">
      <path
        className="hiw-check"
        pathLength={1}
        d="M2.5 8.5L6.3 12.2L13.5 4.4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * A WhatsApp message whose confirm button gets pressed. The button is HTML so
 * the label of every language centres itself.
 */
export function CustomerConfirmsArt({
  isRTL,
  confirmLabel,
}: {
  isRTL: boolean
  confirmLabel: string
}) {
  const mirror = mirrorForRtl(isRTL)
  // The WhatsApp mark is never mirrored; only its side changes.
  const markX = isRTL ? 180 - MARK.inset - MARK.size : MARK.inset

  return (
    <>
      <svg viewBox="0 0 180 144" fill="none" focusable="false">
        <g className="hiw-bubble">
          <path
            transform={mirror}
            d="M28 18H152Q170 18 170 36V100Q170 118 152 118H42L19 132.5Q15.5 134.5 16.6 130.5L21.5 113.5Q10 109 10 96V36Q10 18 28 18Z"
            className="fill-(--art-bubble) stroke-(--art-bubble-edge)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <g transform={`translate(${markX} 28) scale(1.5)`}>
            <path
              d="M3.1 21L4.5 16.1A9.7 9.7 0 1 1 8 19.6Z"
              className="stroke-(--art-bubble-mark)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              className="fill-(--art-bubble-mark)"
              d="M9.1 7.1c.3 0 .55 0 .75.45l.95 2.25c.1.22.05.42-.08.6l-.65.82c-.14.17-.17.33-.05.55.85 1.5 2.1 2.65 3.7 3.4.25.12.43.1.6-.08l.85-1.02c.18-.23.38-.25.62-.15l2.15 1.02c.25.13.38.22.38.42.02.65-.25 1.5-.85 1.98-.6.5-1.4.75-2.3.6-1.55-.23-3.2-.9-4.75-2.35-1.6-1.5-2.8-3.4-3.02-4.85-.17-1.1.3-2.25 1-2.9.2-.2.45-.74.7-.74Z"
            />
          </g>
          <g transform={mirror}>
            {[
              { y: 37, width: 78.5 },
              { y: 53, width: 54 },
            ].map(({ y, width }, index) => (
              <rect
                key={y}
                className="hiw-line fill-(--art-bubble-line)"
                style={{ '--hiw-i': index } as CSSProperties}
                x="72"
                y={y}
                width={width}
                height="7.5"
                rx="3.75"
              />
            ))}
          </g>
        </g>
      </svg>
      <div
        className="hiw-confirm"
        style={{ '--hiw-chars': confirmLabel.length } as CSSProperties}
      >
        <span className="hiw-confirm-ring" />
        <span className="hiw-confirm-idle">
          <span>{confirmLabel}</span>
        </span>
        <span className="hiw-confirm-done">
          <Check />
          <span>{confirmLabel}</span>
        </span>
      </div>
    </>
  )
}
