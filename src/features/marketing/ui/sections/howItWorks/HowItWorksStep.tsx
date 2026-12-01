'use client'

import { useInView } from 'framer-motion'
import { useRef, type ReactNode } from 'react'

interface HowItWorksStepProps {
  /** Zero-based position in the flow. */
  index: number
  art: ReactNode
  title: string
  description: string
}

/**
 * One step of the story. It only reports when its art is on screen; the
 * one-time motion lives in the `.hiw-*` rules of `globals.css`.
 */
export function HowItWorksStep({
  index,
  art,
  title,
  description,
}: HowItWorksStepProps) {
  const artRef = useRef<HTMLDivElement>(null)
  const inView = useInView(artRef, {
    once: true,
    amount: 0.6,
    // Clear of the sticky call to action on phones.
    margin: '0px 0px -96px 0px',
  })

  return (
    <li
      data-play={inView}
      className="hiw-step relative flex min-w-0 flex-col items-center text-center"
    >
      {index > 0 && <span aria-hidden className="hiw-connector mb-5 lg:mb-0" />}
      <div
        ref={artRef}
        aria-hidden
        className="hiw-art h-34 w-42.5 lg:h-40 lg:w-50"
      >
        {art}
      </div>
      {/* The list already announces each step's position. */}
      <p
        aria-hidden
        className="text-primary mt-3 text-lg font-bold tabular-nums lg:mt-5"
      >
        {String(index + 1).padStart(2, '0')}
      </p>
      {/* One line each: the type steps down where a column is under 328 px. */}
      <h3 className="text-h3 text-foreground font-bold text-balance max-[360px]:text-[1.125rem] lg:max-xl:text-[1.125rem]">
        {title}
      </h3>
      <p className="text-body text-muted-foreground mt-1 text-balance xl:text-[1rem]">
        {description}
      </p>
    </li>
  )
}
