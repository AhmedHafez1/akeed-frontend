'use client'

import { useTranslations } from 'next-intl'
import type { StoreOutcomeText } from './storeOutcome'

/** Words a `StoreOutcome` line or warning as one sentence run. */
export function useStoreOutcomeText() {
  const tCancel = useTranslations('customerCancellation')
  const tSync = useTranslations('dashboard.table.storeSync')
  return (parts: StoreOutcomeText[] | undefined): string | undefined => {
    if (!parts?.length) return undefined
    return parts
      .map(({ namespace, key }) =>
        namespace === 'customerCancellation' ? tCancel(key) : tSync(key)
      )
      .map((text) => (/[.!?؟。۔]$/.test(text) ? text : text + '.'))
      .join(' ')
  }
}
