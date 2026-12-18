import type { BonusTier, CreditSummary } from './billing.types'

/**
 * The top-up bonus as the server grants it. Tiers come from the billing
 * summary and are keyed on the amount paid. The server rounds the bonus down
 * in whole messages (stored credits), so this does the same before turning it
 * back into displayed credits; the checkout response carries the exact figure.
 */
export function bonusPercentFor(
  totalMinor: number,
  tiers: readonly BonusTier[]
): number {
  let percent = 0
  for (const tier of tiers) {
    if (totalMinor >= tier.minTotalMinor) percent = tier.percent
  }
  return percent
}

/** The bonus a purchase of `quantity` displayed credits earns, in displayed credits. */
export function bonusCreditsFor(
  quantity: number,
  totalMinor: number,
  tiers: readonly BonusTier[],
  price: Pick<CreditSummary['price'], 'creditsPerMessage'>
): number {
  const perMessage = price.creditsPerMessage
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !(perMessage > 0))
    return 0
  const messages = Math.floor(quantity / perMessage)
  return (
    Math.floor((messages * bonusPercentFor(totalMinor, tiers)) / 100) *
    perMessage
  )
}

/** The first tier above `totalMinor`, or null when it already earns the top one. */
export function nextBonusTier(
  totalMinor: number,
  tiers: readonly BonusTier[]
): BonusTier | null {
  return tiers.find((tier) => tier.minTotalMinor > totalMinor) ?? null
}
