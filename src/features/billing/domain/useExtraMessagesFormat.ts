'use client'

import { useLocale } from 'next-intl'
import { getFormatLocale } from '@/shared/lib/locale'
import { formatMessageCount, isolateLtr } from './planPresentation'
import { formatUsdMicros } from './extraMessages'

/**
 * Formatting for extra-message copy: USD amounts isolated as LTR so they read
 * right inside Arabic and Urdu sentences, counts in Latin digits like the
 * plan figures, and calendar dates (read in UTC, as period dates are).
 */
export function useExtraMessagesFormat() {
  const locale = useLocale()
  const dates = new Intl.DateTimeFormat(
    `${getFormatLocale(locale)}-u-nu-latn`,
    {
      dateStyle: 'long',
      timeZone: 'UTC',
    }
  )
  return {
    money: (micros: number) => isolateLtr(formatUsdMicros(micros)),
    count: (value: number) => ({
      count: value,
      formatted: formatMessageCount(value),
    }),
    date: (value: string | null) => {
      const time = value ? Date.parse(value) : Number.NaN
      return Number.isFinite(time) ? dates.format(new Date(time)) : null
    },
  }
}
