/** The message bubble, drawn for left-to-right in the 180 by 144 art box. */
export const BUBBLE_PATH =
  'M28 18H152Q170 18 170 36V100Q170 118 152 118H42L19 132.5Q15.5 134.5 16.6 130.5L21.5 113.5Q10 109 10 96V36Q10 18 28 18Z'

/** The WhatsApp mark on a 24-unit grid. Never mirror it. */
export function WhatsAppMark({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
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
  )
}
