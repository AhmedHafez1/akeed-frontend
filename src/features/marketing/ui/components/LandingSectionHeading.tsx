'use client'

import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface LandingSectionHeadingProps {
  /** Small brand-tinted kicker above the title. */
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  isRTL: boolean
  /** Centre only over a layout that is itself centred. */
  align?: 'start' | 'center'
  className?: string
}

/**
 * The one heading block every marketing section below the hero renders.
 *
 * The page previously carried two incompatible header patterns: a centred
 * `.landing-section-header` stack (Problem, HowItWorks, FAQ) and a
 * start-aligned one written inline (Trust, Pricing). Reading down
 * the page, the title alignment flipped four times. Pricing had also drifted
 * off the type scale entirely — a literal `text-3xl sm:text-4xl` where every
 * other section used `text-h1`.
 *
 * Encoding it once means a section can no longer drift on its own. Alignment
 * follows the reading direction by default, because these headers sit above
 * start-aligned card grids and a centred title over a left-aligned grid reads
 * as an accident. `align="center"` is for a section whose content is centred
 * too, such as the three connected steps of HowItWorks.
 */
export function LandingSectionHeading({
  eyebrow,
  title,
  description,
  isRTL,
  align = 'start',
  className,
}: LandingSectionHeadingProps) {
  const startAlignment = isRTL ? 'text-right' : 'text-left'
  // Centring is set from the wrapper: the title and description keep plain
  // class strings, because `cn` would drop `text-h1` and `text-lead` as
  // conflicting with the text colour beside them.
  const alignment =
    align === 'center'
      ? 'text-center lg:mb-14 [&>*]:mx-auto [&>h2+p]:mt-3'
      : startAlignment

  return (
    <div className={cn('mb-10', alignment, className)}>
      {eyebrow ? (
        <p
          className={cn(
            'text-primary',
            align === 'center'
              ? 'mb-2 text-base font-bold'
              : 'mb-3 text-sm font-semibold'
          )}
        >
          {eyebrow}
        </p>
      ) : null}

      <h2 className="text-h1 text-foreground max-w-5xl text-balance">
        {title}
      </h2>

      {description ? (
        <p className="text-lead text-muted-foreground mt-4 max-w-3xl text-pretty">
          {description}
        </p>
      ) : null}
    </div>
  )
}
