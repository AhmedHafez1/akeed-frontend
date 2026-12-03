/**
 * Order values every Standalone order path shares: the manual order form and
 * the file import. The currency list mirrors the backend's
 * CANONICAL_ORDER_CURRENCIES; keep this the only frontend copy.
 */
export const orderCurrencies = [
  'USD',
  'EUR',
  'EGP',
  'SAR',
  'AED',
  'QAR',
  'KWD',
  'BHD',
  'OMR',
  'JOD',
  'MAD',
  'LYD',
] as const

export type OrderCurrency = (typeof orderCurrencies)[number]

export const DEFAULT_ORDER_CURRENCY: OrderCurrency = 'EGP'

/** Each served market's own currency; mirrors the backend COUNTRY_CURRENCIES. */
const countryCurrencies: Readonly<Record<string, OrderCurrency>> = {
  EG: 'EGP',
  SA: 'SAR',
  AE: 'AED',
  QA: 'QAR',
  KW: 'KWD',
  BH: 'BHD',
  OM: 'OMR',
  JO: 'JOD',
  MA: 'MAD',
  LY: 'LYD',
}

/** The markets Akeed serves, by ISO country code. */
export const orderCountries: readonly string[] = Object.keys(countryCurrencies)

export function currencyForCountry(country: string): OrderCurrency | undefined {
  return countryCurrencies[country.toUpperCase()]
}

export function isOrderCurrency(
  value: string | null | undefined
): value is OrderCurrency {
  return orderCurrencies.includes(value as OrderCurrency)
}

export function orderTotalDecimalPlaces(currency: string): number {
  return currency.toUpperCase() === 'LYD' ? 3 : 2
}

export function isValidOrderTotal(value: string, currency: string): boolean {
  const match = /^(0|[1-9]\d{0,9})(?:\.(\d+))?$/.exec(value)
  if (!match) return false
  const [, whole, fraction = ''] = match
  return (
    fraction.length <= orderTotalDecimalPlaces(currency) &&
    /[1-9]/.test(whole + fraction)
  )
}

/**
 * The canonical payment method of a cash-on-delivery order, the only kind
 * Akeed verifies. The manual form sends it as a constant rather than asking
 * the merchant, because the backend still requires the field.
 */
export const COD_PAYMENT_METHOD = 'cash_on_delivery' as const
