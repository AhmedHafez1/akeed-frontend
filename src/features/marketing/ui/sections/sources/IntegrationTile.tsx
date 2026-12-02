import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { AcquisitionTarget } from '@/features/marketing/domain/acquisitionPaths'
import { IntegrationMark } from './IntegrationMark'

// A row on phones, a centred tile from tablet up.
const TILE_CLASS =
  'group border-border bg-card rounded-card hover:border-primary-border hover:bg-primary-subtle/35 active:bg-primary-subtle focus-visible:ring-ring focus-visible:ring-offset-background grid h-full min-h-21 grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3.5 border px-4 py-3.5 text-start transition-[border-color,background-color,translate,scale] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] motion-reduce:transition-none sm:flex sm:flex-col sm:gap-0 sm:px-5 sm:pt-7 sm:pb-5 sm:text-center sm:motion-safe:hover:-translate-y-0.75 lg:px-4'

const ARROW_CLASS =
  'size-4.5 shrink-0 transition-[translate] duration-200 ease-out rtl:-scale-x-100 motion-reduce:transition-none'

interface IntegrationTileProps {
  /** Zero-based, for the slight stagger of the entrance. */
  index: number
  sourceId: string
  target: AcquisitionTarget
  title: string
  description: string
  /** A second, quieter line under the description. */
  also?: string
  cta: string
}

/** One way to start with Akeed. The whole tile is its only link. */
export function IntegrationTile({
  index,
  sourceId,
  target,
  title,
  description,
  also,
  cta,
}: IntegrationTileProps) {
  const isExternal = target.kind === 'external'

  const content = (
    <>
      <IntegrationMark sourceId={sourceId} />
      {/* Plain class strings: `cn` would drop a type size beside a colour. */}
      <span className="flex min-w-0 flex-col sm:mt-4 sm:items-center">
        <h3 className="text-foreground text-[1.0625rem] leading-(--leading-title) font-bold text-balance sm:text-[1.25rem] lg:text-[1.125rem]">
          {title}
        </h3>
        <span className="text-muted-foreground text-[0.875rem] leading-(--leading-body) text-pretty sm:mt-1 sm:text-[0.9375rem]">
          {description}
        </span>
        {also ? (
          <span className="text-muted-foreground text-[0.8125rem] leading-(--leading-body) text-pretty sm:mt-1.5">
            {also}
          </span>
        ) : null}
      </span>
      <span className="text-primary flex items-center gap-2 text-[0.9375rem] font-bold sm:mt-auto sm:pt-5">
        {/* A phone row shows the arrow alone; the label stays in the name. */}
        <span className="sr-only sm:not-sr-only">{cta}</span>
        {isExternal ? (
          <ArrowUpRight
            aria-hidden="true"
            className={`${ARROW_CLASS} group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5`}
          />
        ) : (
          <ArrowRight
            aria-hidden="true"
            className={`${ARROW_CLASS} group-hover:translate-x-0.75 rtl:group-hover:-translate-x-0.75`}
          />
        )}
      </span>
    </>
  )

  return (
    <li style={{ '--int-i': index } as CSSProperties}>
      {isExternal ? (
        // The install click tracker rewrites this href with campaign tags.
        <a href={target.href} className={TILE_CLASS} suppressHydrationWarning>
          {content}
        </a>
      ) : (
        <Link href={target.href} className={TILE_CLASS}>
          {content}
        </Link>
      )}
    </li>
  )
}
