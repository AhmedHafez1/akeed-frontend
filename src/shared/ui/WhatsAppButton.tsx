'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { createAkeedWhatsAppUrl } from '@/shared/lib/whatsapp'
import { cn } from '@/shared/lib/utils'

interface WhatsAppButtonProps {
  docked?: boolean
}

export function WhatsAppButton({ docked = false }: WhatsAppButtonProps) {
  const t = useTranslations('whatsapp_button')

  const handleClick = () => {
    window.open(
      createAkeedWhatsAppUrl(t('message')),
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'focus-visible:ring-ring flex size-12 touch-manipulation items-center justify-center rounded-full bg-[#087d48] transition-[box-shadow,translate] duration-300 ease-out hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        !docked &&
          'fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 shadow-lg shadow-emerald-900/20 hover:shadow-xl'
      )}
      aria-label={t('text')}
    >
      <Image
        src="/images/landing/logos/wa_icon_1.png"
        alt=""
        width={42}
        height={42}
        unoptimized
        className="size-10.5 shrink-0 object-contain brightness-0 invert"
      />
    </button>
  )
}
