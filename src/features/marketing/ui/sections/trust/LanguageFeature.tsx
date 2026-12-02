'use client'

import { useTranslations } from 'next-intl'
import { useEntrance } from '@/features/marketing/ui/components/useEntrance'
import {
  getLocaleDirection,
  getLocaleNativeName,
  SUPPORTED_LOCALES,
} from '@/shared/lib/locale'
import { LanguagesArt } from './art/LanguagesArt'

/**
 * Arabic first, with the other interface languages named in their own words.
 * The list is the app's own, so it cannot claim a language Akeed lacks.
 */
export function LanguageFeature({ isRTL }: { isRTL: boolean }) {
  const t = useTranslations('trust.languages')
  const { ref, play } = useEntrance<HTMLDivElement>(0.35)

  return (
    <div
      ref={ref}
      data-play={play}
      className="trs border-border mt-7 flex flex-col items-center gap-3 border-t pt-7 text-center md:mt-12 md:flex-row md:justify-center md:gap-12 md:pt-12 md:text-start"
    >
      <div aria-hidden className="trs-art h-24 w-32 shrink-0 md:h-39 md:w-52">
        <LanguagesArt isRTL={isRTL} />
      </div>
      <div className="min-w-0 md:max-w-lg">
        <h3 className="text-foreground text-[1.375rem] leading-(--leading-title) font-bold text-balance md:text-[1.75rem]">
          {t('title')}
        </h3>
        <p className="text-muted-foreground mt-1 text-[0.9375rem] leading-(--leading-body) text-balance md:text-[1.0625rem]">
          {t('description')}
        </p>
        <ul
          aria-label={t('list_label')}
          className="text-foreground mt-3 grid grid-cols-[repeat(3,auto)] justify-center justify-items-center gap-x-8 gap-y-0.5 text-[0.9375rem] leading-[1.9] font-semibold md:flex md:flex-wrap md:justify-start md:gap-x-5 md:gap-y-1"
        >
          {SUPPORTED_LOCALES.map((code) => (
            <li key={code} lang={code} dir={getLocaleDirection(code)}>
              {getLocaleNativeName(code)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
