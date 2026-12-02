import { mirrorForRtl } from './mirror'
import { OrderDocument } from './OrderDocument'

/** A new order: a document with a generic cart, marked as just arrived. */
export function OrderReceivedArt({ isRTL }: { isRTL: boolean }) {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="hiw-rise">
        <g transform={mirrorForRtl(isRTL)}>
          <OrderDocument lineClassName="hiw-line" />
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
