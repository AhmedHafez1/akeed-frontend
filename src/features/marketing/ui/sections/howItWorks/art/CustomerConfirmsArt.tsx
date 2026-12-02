import type { CSSProperties } from 'react'
import { BUBBLE_PATH, WhatsAppMark } from './messageShapes'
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
            d={BUBBLE_PATH}
            className="fill-(--art-bubble) stroke-(--art-bubble-edge)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <WhatsAppMark transform={`translate(${markX} 28) scale(1.5)`} />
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
