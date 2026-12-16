'use client'

import {
  useLayoutEffect,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { Popover, Text } from '@shopify/polaris'
import { useInfoHint } from '@/shared/hooks/useInfoHint'

/**
 * The embedded (Polaris) counterpart of `HintTrigger`: any small element
 * explains itself in a Polaris popover on hover, keyboard focus or tap.
 * A click on it never reaches the row or card around it.
 */
export function PolarisHint({
  content,
  label,
  rich = false,
  activatorClassName = '',
  children,
}: {
  content: ReactNode
  /** The element's name when its own content says nothing (an icon). */
  label?: string
  rich?: boolean
  activatorClassName?: string
  children: ReactNode
}) {
  const {
    id,
    ref: activatorRef,
    contentRef,
    open,
    close,
    hoverHandlers,
    handlers,
  } = useInfoHint()
  const maxHeight = useAvailableHeight(open, activatorRef)
  return (
    <span className="inline-flex items-center align-middle [&>span]:inline-flex">
      <Popover
        activatorWrapper="span"
        active={open}
        autofocusTarget="none"
        preventFocusOnClose
        preferredPosition="above"
        onClose={close}
        activator={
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
            className={
              'inline-flex shrink-0 cursor-pointer items-center border-0 bg-transparent p-0 align-middle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--p-color-border-focus) ' +
              activatorClassName
            }
          >
            {children}
          </button>
        }
      >
        <Popover.Pane>
          <Popover.Section>
            <div
              ref={contentRef}
              id={id}
              role="tooltip"
              {...hoverHandlers}
              style={{
                width: rich ? 352 : 256,
                maxWidth: 'calc(100vw - 64px)',
                maxHeight,
                overflowY: 'auto',
                overflowWrap: 'anywhere',
              }}
            >
              {typeof content === 'string' ? (
                <Text as="p">{content}</Text>
              ) : (
                content
              )}
            </div>
          </Popover.Section>
        </Popover.Pane>
      </Popover>
    </span>
  )
}

/** Room for the panel on the roomier side of the icon, so Polaris never clips it. */
function useAvailableHeight(
  open: boolean,
  activatorRef: RefObject<HTMLButtonElement | null>
) {
  const [height, setHeight] = useState<number | undefined>(undefined)
  useLayoutEffect(() => {
    if (!open) return
    const measure = () => {
      const rect = activatorRef.current?.getBoundingClientRect()
      if (!rect) return
      const space = Math.max(rect.top, window.innerHeight - rect.bottom)
      setHeight(Math.max(96, space - PANEL_CHROME))
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, activatorRef])
  return height
}

/** Popover margins, section padding and border around the content. */
const PANEL_CHROME = 48
