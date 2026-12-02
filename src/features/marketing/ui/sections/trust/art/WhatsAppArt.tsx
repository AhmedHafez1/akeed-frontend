import {
  BUBBLE_PATH,
  WhatsAppMark,
} from '@/features/marketing/ui/sections/howItWorks/art/messageShapes'
import { mirrorForRtl } from '@/features/marketing/ui/sections/howItWorks/art/mirror'

/** The How It Works message bubble, holding the WhatsApp mark alone. */
export function WhatsAppArt({ isRTL }: { isRTL: boolean }) {
  return (
    <svg viewBox="0 0 180 144" fill="none" focusable="false">
      <g className="trs-enter">
        <path
          transform={mirrorForRtl(isRTL)}
          d={BUBBLE_PATH}
          className="fill-(--art-bubble) stroke-(--art-bubble-edge)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <WhatsAppMark transform="translate(54 32) scale(3)" />
      </g>
    </svg>
  )
}
