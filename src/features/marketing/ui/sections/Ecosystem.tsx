'use client'

import { Store } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect, useRef, type ReactNode } from 'react'
import { getStartRoutes } from '@/shared/config/commerceSources'
import { cn } from '@/shared/lib/utils'

interface Channel {
  id: string
  label: string
  mark: ReactNode
  /** Wide marks need a wider box to read at the same optical size. */
  markClassName?: string
}

function PngMark({ src, className }: { src: string; className?: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={48}
      height={48}
      unoptimized
      draggable={false}
      className={cn('h-full w-full object-contain', className)}
    />
  )
}

function ChannelItem({ label, mark, markClassName }: Omit<Channel, 'id'>) {
  return (
    <div className="text-foreground/75 flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-1.5 font-medium whitespace-nowrap">
      <span
        data-store-mark
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center',
          markClassName
        )}
      >
        {mark}
      </span>
      <span className="text-base sm:text-lg">{label}</span>
    </div>
  )
}

function Ecosystem() {
  const t = useTranslations('ecosystem')
  const viewportRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<HTMLDivElement>(null)

  // A store appears only while its start route is switched on.
  const startRouteIds = new Set(getStartRoutes().map((route) => route.id))

  const allChannels: Array<Channel & { requiresStartRoute?: boolean }> = [
    {
      id: 'shopify',
      label: 'Shopify',
      mark: <PngMark src="/images/landing/logos/shopify_icon_1.png" />,
    },
    {
      id: 'independent',
      label: t('independent'),
      mark: (
        <span className="bg-muted text-foreground/80 flex h-8 w-8 items-center justify-center rounded-full">
          <Store aria-hidden className="h-5 w-5" strokeWidth={2} />
        </span>
      ),
    },
    {
      id: 'woocommerce',
      requiresStartRoute: true,
      label: 'WooCommerce',
      markClassName: 'w-11',
      mark: (
        <PngMark src="/images/landing/logos/woo.png" className="scale-[1.5]" />
      ),
    },
    {
      id: 'easyorders',
      requiresStartRoute: true,
      label: 'EasyOrders',
      // The source file is the full wordmark; show only its icon.
      mark: (
        <span className="block h-7 w-[1.47rem] overflow-hidden">
          <Image
            src="/images/landing/logos/easy-order.png"
            alt=""
            width={561}
            height={117}
            unoptimized
            draggable={false}
            className="h-7 w-auto max-w-none"
          />
        </span>
      ),
    },
  ]

  const channels = allChannels.filter(
    (channel) => !channel.requiresStartRoute || startRouteIds.has(channel.id)
  )

  useEffect(() => {
    const viewport = viewportRef.current
    const group = groupRef.current
    if (!viewport || !group) return

    const fitMarquee = () => {
      const cycleWidth = group.getBoundingClientRect().width
      const markWidths = Array.from(
        group.querySelectorAll('[data-store-mark] > *'),
        (mark) => mark.getBoundingClientRect().width
      )
      // Fit the strip so a mark clears one edge before its copy enters the other.
      const width = Math.floor(cycleWidth - Math.max(0, ...markWidths))
      if (width > 0) viewport.style.setProperty('--marquee-width', width + 'px')
    }

    fitMarquee()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(fitMarquee)
    observer.observe(group)
    return () => observer.disconnect()
  }, [])

  // The track slides by one complete group, then restarts on its identical copy.
  const group = (duplicate: boolean) => (
    <div
      ref={duplicate ? undefined : groupRef}
      className={cn(
        'flex shrink-0 items-center gap-x-5 pe-5 sm:gap-x-8 sm:pe-8',
        'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3 motion-reduce:pe-0',
        duplicate && 'motion-reduce:hidden'
      )}
    >
      {channels.map(({ id, label, mark, markClassName }) => (
        <ChannelItem
          key={id}
          label={label}
          mark={mark}
          markClassName={markClassName}
        />
      ))}
    </div>
  )

  return (
    <div className="w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4">
        <h2 className="text-muted-foreground text-sm font-semibold tracking-[0.18em] uppercase rtl:text-lg rtl:tracking-normal">
          {t('eyebrow')}
        </h2>

        {/* The moving track is decorative. */}
        <ul aria-label={t('sources_label')} className="sr-only">
          {channels.map(({ id, label }) => (
            <li key={id}>{label}</li>
          ))}
        </ul>

        <div
          ref={viewportRef}
          aria-hidden
          dir="ltr"
          className="w-full max-w-[var(--marquee-width,10rem)] overflow-hidden mask-[linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] motion-reduce:max-w-full motion-reduce:mask-none"
        >
          <div
            className="animate-marquee flex w-max py-1 hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center"
            style={{ animationDuration: channels.length === 2 ? '12s' : '16s' }}
          >
            {group(false)}
            {group(true)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Ecosystem
