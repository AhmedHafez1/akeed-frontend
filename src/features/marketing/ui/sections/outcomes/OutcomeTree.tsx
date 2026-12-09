'use client'

import { useInView } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { ConfirmationRequestArt } from './art/ConfirmationRequestArt'
import { OutcomeBranch } from './OutcomeBranch'
import { OutcomeFan } from './OutcomeFan'
import type { OutcomeTone } from './outcomeTone'

const OUTCOMES: ReadonlyArray<{
  key: 'confirmed' | 'canceled' | 'no_reply' | 'change_requested'
  tone: OutcomeTone
}> = [
  { key: 'confirmed', tone: 'confirmed' },
  { key: 'canceled', tone: 'canceled' },
  { key: 'no_reply', tone: 'waiting' },
  { key: 'change_requested', tone: 'change' },
]

/**
 * One request branching into four answers. It only reports when it is on
 * screen; the one-time motion lives in the `.otc-*` rules of `globals.css`.
 */
export function OutcomeTree({ isRTL }: { isRTL: boolean }) {
  const t = useTranslations('outcomes')
  const treeRef = useRef<HTMLDivElement>(null)
  const inView = useInView(treeRef, {
    once: true,
    amount: 0.45,
    // Clear of the sticky call to action on phones.
    margin: '0px 0px -96px 0px',
  })

  return (
    <div
      ref={treeRef}
      data-play={inView}
      className="otc-tree mx-auto max-w-104 md:max-w-5xl"
    >
      <div className="otc-origin flex items-center gap-3 md:flex-col md:gap-2 md:text-center">
        <div
          aria-hidden
          className="otc-request h-10.5 w-12 shrink-0 md:h-14 md:w-16"
        >
          <ConfirmationRequestArt isRTL={isRTL} />
        </div>
        <p className="text-foreground text-[1rem] leading-(--leading-title) font-semibold">
          {t('request')}
        </p>
      </div>
      <div aria-hidden className="otc-trunk mx-auto mt-2 hidden h-5 md:block" />
      <div aria-hidden className="otc-junction hidden md:block">
        <span />
      </div>
      <OutcomeFan />
      {/* No column gap: the curves end at 1/8, 3/8, 5/8 and 7/8 of the width. */}
      <ul className="grid md:mt-2 md:grid-cols-4">
        {OUTCOMES.map(({ key, tone }, index) => (
          <OutcomeBranch
            key={key}
            tone={tone}
            index={index}
            isRTL={isRTL}
            title={t(`${key}.title`)}
            action={t(`${key}.result`)}
            description={t(`${key}.description`)}
          />
        ))}
      </ul>
    </div>
  )
}
