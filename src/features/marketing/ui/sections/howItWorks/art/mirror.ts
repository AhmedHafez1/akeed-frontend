/**
 * Drawn for left-to-right in the 180-wide art box; this flips a shape for
 * right-to-left. Never apply it to text or to a brand mark.
 */
export function mirrorForRtl(isRTL: boolean): string | undefined {
  return isRTL ? 'matrix(-1 0 0 1 180 0)' : undefined
}
