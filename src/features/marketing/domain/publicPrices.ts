import {
  CREDIT_CURRENCY,
  CREDIT_MESSAGE_PRICE_MINOR,
  CREDIT_PURCHASE_MIN,
  CREDIT_UNIT_PRICE_MINOR,
  OWN_NUMBER_MESSAGE_PRICE_MINOR,
} from '@/shared/config/pricing'
import { formatBalance } from '@/shared/lib/balanceMoney'
import type { SupportedLocale } from '@/shared/lib/locale'

/**
 * The public prices as text, for copy that quotes them, so no message file
 * holds a number that a price change would leave behind.
 */
export function getPublicPriceValues(locale: SupportedLocale) {
  const money = (minor: number) => formatBalance(minor, CREDIT_CURRENCY, locale)

  return {
    akeed: money(CREDIT_MESSAGE_PRICE_MINOR),
    own: money(OWN_NUMBER_MESSAGE_PRICE_MINOR),
    minimum: money(CREDIT_PURCHASE_MIN * CREDIT_UNIT_PRICE_MINOR),
  }
}
