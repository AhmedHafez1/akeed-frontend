/**
 * Whole hours between an order held as a possible duplicate and the earlier
 * order it matches (0 under an hour). Null when either time is missing.
 */
export function duplicateHoursEarlier(
  createdAt: string | null | undefined,
  earlierCreatedAt: string | null | undefined
): number | null {
  if (!createdAt || !earlierCreatedAt) return null
  const later = Date.parse(createdAt)
  const earlier = Date.parse(earlierCreatedAt)
  if (Number.isNaN(later) || Number.isNaN(earlier)) return null
  return Math.max(0, Math.floor((later - earlier) / 3_600_000))
}
