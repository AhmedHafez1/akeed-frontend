'use client'

import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { formatShortDate } from '../lib/orderDisplay'
import type { NeedsActionItem } from '../model/dashboard.model'
import { deliveryFailureKey } from './deliveryFailure'

/** The earlier order a possible duplicate matches, as the reason names it. */
export interface DuplicateReasonInput {
  earlierLabel: string | null
  /** Whole hours between the two orders; null when a time is missing. */
  hoursEarlier: number | null
}

/**
 * Why an order is waiting on the merchant, as one short line. A failed
 * delivery is critical; everything else is a quiet note.
 */
export function useNeedsActionReason(
  reason: NeedsActionItem['reason'],
  timeZone: string,
  shipping?: NeedsActionItem['shipping'],
  duplicate?: DuplicateReasonInput
): { text: string; isCritical: boolean } {
  const t = useTranslations('dashboard.overview.needsAction.reason')
  const tFailure = useTranslations('dashboard.confirmations.status.failure')
  const { locale } = useLocaleInfo()

  if (reason.type === 'change_requested') {
    return {
      text: t('change_requested', {
        date: formatShortDate(reason.since, locale, timeZone),
      }),
      isCritical: true,
    }
  }
  if (reason.type === 'delivery_request') {
    return {
      text: t('delivery_request', {
        date: formatShortDate(
          shipping?.customer_replied_at ?? reason.since,
          locale,
          timeZone
        ),
      }),
      isCritical: true,
    }
  }
  if (reason.type === 'shipping_not_reachable') {
    return { text: t('shipping_not_reachable'), isCritical: true }
  }
  if (reason.type === 'possible_duplicate') {
    const order = duplicate?.earlierLabel ?? t('possible_duplicate_fallback')
    const hours = duplicate?.hoursEarlier ?? null
    return {
      text:
        hours === null
          ? t('possible_duplicate_untimed', { order })
          : t('possible_duplicate', { order, hours }),
      isCritical: false,
    }
  }
  if (reason.type === 'risky_customer') {
    return { text: t('risky_customer'), isCritical: false }
  }
  if (reason.type === 'no_whatsapp') {
    return { text: t('no_whatsapp'), isCritical: true }
  }
  if (reason.type === 'delivery_failed') {
    return {
      text: t('delivery_failed', {
        reason: tFailure(deliveryFailureKey(reason.failure_code)),
      }),
      isCritical: true,
    }
  }
  if (reason.type === 'send_failed') {
    return { text: t('send_failed'), isCritical: true }
  }
  if (reason.type.startsWith('deposit_')) {
    return {
      text: t(reason.type, {
        date: formatShortDate(reason.since, locale, timeZone),
      }),
      isCritical:
        reason.type === 'deposit_discount_failed' ||
        reason.type === 'deposit_request_failed',
    }
  }
  return {
    text:
      reason.type === 'read_no_reply'
        ? t('read_no_reply', { hours: reason.hours ?? 0 })
        : t(reason.type, {
            date: formatShortDate(reason.since, locale, timeZone),
          }),
    isCritical: false,
  }
}
