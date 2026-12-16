'use client'

import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { HintTrigger } from './hint-trigger'

/**
 * A small ⓘ button whose explanation opens on hover, tap or focus, the
 * way Shopify shows help. Use it instead of a visible helper paragraph.
 */
export function InfoHint({
  label,
  content,
  rich = false,
}: {
  label: string
  content: ReactNode
  rich?: boolean
}) {
  return (
    <HintTrigger
      label={label}
      content={content}
      rich={rich}
      className="text-ink-muted hover:bg-neutral-soft size-6 justify-center rounded-sm p-0.5 align-middle"
    >
      <Info className="size-4" aria-hidden="true" />
    </HintTrigger>
  )
}
