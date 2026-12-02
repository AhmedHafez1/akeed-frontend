'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { trackMarketingEvent, type MarketingEvent } from './marketingEvents'

/** Reports `event` once, the first time a fifth of the element is on screen. */
export function useSectionViewed<T extends Element>(
  event: MarketingEvent
): RefObject<T | null> {
  const ref = useRef<T>(null)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        trackMarketingEvent(event)
      },
      { threshold: 0.2 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [event])

  return ref
}
