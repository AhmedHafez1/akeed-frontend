'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect, useState, type RefObject } from 'react'
import { useAcquisition } from '@/features/marketing/domain/useAcquisition'
import { AcquisitionCta } from '@/features/marketing/ui/components/AcquisitionCta'
import { WhatsAppButton } from '@/shared/ui/WhatsAppButton'
import { cn } from '@/shared/lib/utils'

const actionClass =
  'h-12 min-w-0 gap-1 px-1 text-center text-[13px] whitespace-nowrap max-[359px]:text-xs'

export function StickyMobileCta({
  heroRef,
}: {
  heroRef: RefObject<HTMLElement | null>
}) {
  const t = useTranslations('mobile_cta')
  const { targets } = useAcquisition()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return

    const updateVisibility = () => {
      setIsVisible(hero.getBoundingClientRect().bottom <= 0)
    }

    const observer = new ResizeObserver(updateVisibility)
    observer.observe(hero)
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateVisibility)
    }
  }, [heroRef])

  return (
    <div
      className={cn(
        'md:hidden',
        isVisible &&
          'shadow-sticky border-border bg-card/95 fixed inset-x-0 bottom-0 z-50 border-t px-2 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur'
      )}
    >
      <div
        className={cn(
          isVisible &&
            'mx-auto grid max-w-md grid-cols-[minmax(0,2fr)_minmax(0,3.25fr)_3rem] items-center gap-1.5'
        )}
      >
        {isVisible && (
          <>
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
                  className="size-6 shrink-0 object-contain"
                />
              }
            />
          </>
        )}
        <WhatsAppButton docked={isVisible} />
      </div>
    </div>
  )
}
