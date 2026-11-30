'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { createAkeedWhatsAppUrl } from '@/shared/lib/whatsapp'

export function WhatsAppButton() {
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
      className="focus-visible:ring-ring flex size-12 touch-manipulation items-center justify-center rounded-full bg-[#087d48] shadow-lg shadow-emerald-900/20 transition-shadow duration-300 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
