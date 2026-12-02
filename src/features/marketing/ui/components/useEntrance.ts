'use client'

import { useInView } from 'framer-motion'
import { useRef } from 'react'

/**
 * Reports once that a block is on screen, for a one-time entrance written in
 * `globals.css`. Spread `ref` on the block and set `data-play={play}` on it.
 */
export function useEntrance<T extends HTMLElement>(amount = 0.25) {
  const ref = useRef<T>(null)
  const play = useInView(ref, {
    once: true,
    amount,
    // Clear of the sticky call to action on phones.
    margin: '0px 0px -96px 0px',
  })

  return { ref, play }
}
