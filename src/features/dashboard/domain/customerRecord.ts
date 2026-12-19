import type { CustomerHistory } from '../model/dashboard.model'

export function resolveCustomerRecord(
  history: CustomerHistory | null | undefined
) {
  if (!history) return null
  const bad = history.refused + history.no_reply
  const total = bad + history.confirmed
  if (!Number.isFinite(total) || total === 0) return null

  // A single outcome is useful in details but too little for a badge.
  const kind: 'trusted' | 'risky' | null =
    total < 2 ? null : bad * 3 >= total ? 'risky' : 'trusted'
  return {
    kind,
    total,
    confirmed: history.confirmed,
    otherStores: history.other_stores,
  }
}
