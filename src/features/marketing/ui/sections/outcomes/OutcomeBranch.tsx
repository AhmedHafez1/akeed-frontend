import type { CSSProperties } from 'react'
import { OutcomeOrderArt } from './art/OutcomeOrderArt'
import type { OutcomeTone } from './outcomeTone'

interface OutcomeBranchProps {
  tone: OutcomeTone
  /** Zero-based position, for the slight stagger of the motion. */
  index: number
  isRTL: boolean
  title: string
  action: string
  description: string
}

/**
 * One alternative answer: beside its words on a phone, above them from tablet
 * up. It carries no number, because the three are not steps.
 */
export function OutcomeBranch({
  tone,
  index,
  isRTL,
  title,
  action,
  description,
}: OutcomeBranchProps) {
  // Plain class strings: `cn` would drop a type size beside a text colour.
  return (
    <li
      data-tone={tone}
      style={{ '--otc-i': index } as CSSProperties}
      className="otc-item relative flex min-w-0 items-center gap-2 py-3 ps-10 md:flex-col md:gap-0 md:px-2 md:py-0 md:text-center lg:px-4"
    >
      <span aria-hidden className="otc-rail md:hidden" />
      <span aria-hidden className="otc-elbow md:hidden" />
      <div
        aria-hidden
        className="otc-art h-[4.8rem] w-24 shrink-0 max-[22.5rem]:h-16 max-[22.5rem]:w-20 md:h-32 md:w-40 lg:h-36 lg:w-45"
      >
        <OutcomeOrderArt tone={tone} isRTL={isRTL} />
      </div>
      <div className="min-w-0 md:mt-3">
        <h3 className="text-h3 font-bold text-balance text-(--otc-ink) max-md:text-[1.125rem]">
          {title}
        </h3>
        <p className="text-foreground text-[1rem] leading-(--leading-body) font-semibold text-balance md:mt-0.5 md:text-[1.0625rem] lg:text-[1.125rem]">
          {action}
        </p>
        <p className="text-muted-foreground text-[0.875rem] leading-(--leading-body) text-balance md:mt-0.5 md:text-[0.9375rem] lg:text-[1rem]">
          {description}
        </p>
      </div>
    </li>
  )
}
