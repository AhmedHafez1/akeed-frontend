'use client'

import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useInfoHint } from '@/shared/hooks/useInfoHint'
import { cn } from '@/shared/lib/utils'

/**
 * Any small element (a status badge, a warning icon, the ⓘ of `InfoHint`)
 * that explains itself on hover, keyboard focus or tap. The explanation is
 * a portalled tooltip placed above the element, or below when there is no
 * room. A click on the element never reaches the row or card around it.
 */
export function HintTrigger({
  content,
  label,
  rich = false,
  className,
  children,
}: {
  content: ReactNode
  /** The element's name when its own content says nothing (an icon). */
  label?: string
  rich?: boolean
  className?: string
  children: ReactNode
}) {
  const {
    id,
    ref: activatorRef,
    contentRef,
    open,
    hoverHandlers,
    handlers,
  } = useInfoHint()
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: rich ? 384 : 256,
  })

  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const rect = activatorRef.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.min(rich ? 384 : 256, window.innerWidth - 24)
      const height = contentRef.current?.getBoundingClientRect().height ?? 0
      const top =
        rect.top - height - 8 >= 12 ? rect.top - height - 8 : rect.bottom + 8
      setPosition({
        width,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
        top: Math.max(12, Math.min(top, window.innerHeight - height - 12)),
      })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, activatorRef, contentRef, content, rich])

  return (
    <>
      <button
        type="button"
        ref={activatorRef}
        {...handlers}
        onClick={(event) => {
          event.stopPropagation()
          handlers.onClick()
        }}
        aria-label={label}
        aria-describedby={open ? id : undefined}
        className={cn(
          'ak-focus inline-flex shrink-0 cursor-pointer items-center border-0 bg-transparent p-0',
          className
        )}
      >
        {children}
      </button>
      {open &&
        createPortal(
          <div
            ref={contentRef}
            {...hoverHandlers}
            id={id}
            role="tooltip"
            className="bg-inverse text-inverse-foreground shadow-overlay rounded-control text-ak-caption fixed z-50 max-h-[calc(100dvh-24px)] overflow-y-auto px-3 py-2 text-start wrap-anywhere"
            style={position}
          >
            {content}
          </div>,
          document.body
        )}
    </>
  )
}
