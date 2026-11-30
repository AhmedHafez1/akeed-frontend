'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect, useState, type RefObject } from 'react'
import { useAcquisition } from '@/features/marketing/domain/useAcquisition'
import { AcquisitionCta } from '@/features/marketing/ui/components/AcquisitionCta'
import { WhatsAppButton } from '@/shared/ui/WhatsAppButton'
import { cn } from '@/shared/lib/utils'

const actionClass =
  'h-12 min-w-0 gap-1 px-1 text-center text-[13px] leading-tight max-[359px]:text-xs'

export function StickyMobileCta({
  ctaRef,
}: {
  ctaRef: RefObject<HTMLDivElement | null>
}) {
  const t = useTranslations('mobile_cta')
  const { targets } = useAcquisition()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const ctaRow = ctaRef.current
    if (!ctaRow) return

    const updateVisibility = () => {
      setIsVisible(ctaRow.getBoundingClientRect().bottom <= 0)
    }

    const observer = new ResizeObserver(updateVisibility)
    observer.observe(ctaRow)
    const hero = ctaRow.closest('section')
    if (hero) observer.observe(hero)
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    window.addEventListener('resize', updateVisibility)

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateVisibility)
      window.removeEventListener('resize', updateVisibility)
    }
  }, [ctaRef])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 [--dock-bottom:calc(1rem+env(safe-area-inset-bottom,0px))] [--dock-end:calc(1rem+env(safe-area-inset-right,0px))] [--dock-start:calc(1rem+env(safe-area-inset-left,0px))] md:hidden rtl:[--dock-end:calc(1rem+env(safe-area-inset-left,0px))] rtl:[--dock-start:calc(1rem+env(safe-area-inset-right,0px))]">
      <div
        data-mobile-cta-bar
        inert={!isVisible}
        className={cn(
          'shadow-sticky border-border bg-card/95 grid grid-cols-[minmax(0,2fr)_minmax(0,3.25fr)_3rem] items-center gap-2 border-t ps-(--dock-start) pe-(--dock-end) pt-2.5 pb-(--dock-bottom) backdrop-blur transition-[translate,opacity] duration-225 ease-(--ease-out-quint) motion-reduce:transition-none',
          isVisible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'translate-y-3 opacity-0'
        )}
      >
        <AcquisitionCta
          target={targets.standalone}
          label={t('start')}
          variant="compact"
          className={actionClass}
        />
        <AcquisitionCta
          target={targets.shopify}
          label={t('shopify')}
          variant="compactSecondary"
          className={actionClass}
          leading={
            <Image
              src="/images/landing/logos/shopify_icon_1.png"
              alt=""
              width={24}
              height={24}
              unoptimized
              className="size-5 shrink-0 object-contain min-[360px]:size-6"
            />
          }
        />
      </div>
      <div className="pointer-events-auto absolute end-(--dock-end) bottom-(--dock-bottom)">
        <WhatsAppButton />
      </div>
    </div>
  )
}
