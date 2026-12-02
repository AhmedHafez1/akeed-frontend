import {
  BUBBLE_PATH,
  WhatsAppMark,
} from '@/features/marketing/ui/sections/howItWorks/art/messageShapes'
import { mirrorForRtl } from '@/features/marketing/ui/sections/howItWorks/art/mirror'

/** The confirmation request: the message bubble, holding only the mark. */
export function ConfirmationRequestArt({ isRTL }: { isRTL: boolean }) {
  return (
    <svg viewBox="8 14 164 124" fill="none" focusable="false">
      <path
        transform={mirrorForRtl(isRTL)}
        d={BUBBLE_PATH}
        className="fill-(--art-bubble) stroke-(--art-bubble-edge)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <WhatsAppMark transform="translate(54 32) scale(3)" />
    </svg>
  )
}
