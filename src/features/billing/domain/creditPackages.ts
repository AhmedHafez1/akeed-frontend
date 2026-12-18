import { CREDIT_PRESETS } from '@/shared/config/pricing'
import type { CreditSummary } from './billing.types'
import { bonusCreditsFor, bonusPercentFor } from './topUpBonus'

/**
 * Preset sizes are a presentation layer over the server's continuous range —
 * there is no package concept in the API, only `{ min, max, step }` and a unit
 * price. Any preset a config change would make unpurchasable is dropped rather
 * than offered and then rejected at checkout.
 *
 * The ladder itself lives in `shared/config/pricing` because the public pricing
 * section shows the same sizes and must not drift from this one.
 */
const PRESET_CREDITS = CREDIT_PRESETS

export interface CreditPackage {
  /** Displayed credits, the quantity the purchase API takes. */
  credits: number
  totalMinor: number
  /** Bonus displayed credits this amount earns. */
  bonusCredits: number
  bonusPercent: number
}

export function derivePackages(
  summary: Pick<CreditSummary, 'range' | 'price' | 'bonusTiers'>
): CreditPackage[] {
  const { range, price } = summary
  const tiers = summary.bonusTiers ?? []
  return PRESET_CREDITS.filter(
    (credits) =>
      credits >= range.min && credits <= range.max && credits % range.step === 0
  ).map((credits) => {
    const totalMinor = credits * price.unitPriceMinor
    return {
      credits,
      totalMinor,
      bonusCredits: bonusCreditsFor(credits, totalMinor, tiers, price),
      bonusPercent: bonusPercentFor(totalMinor, tiers),
    }
  })
}
