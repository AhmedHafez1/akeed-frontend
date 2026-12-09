import type { ExtraMessagesView } from '../domain/extraMessages'

/** A Pro store offered extra messages, off, early in its period. */
export function extraMessagesView(
  overrides: Partial<ExtraMessagesView> = {},
  period: Partial<NonNullable<ExtraMessagesView['period']>> = {}
): ExtraMessagesView {
  return {
    offered: true,
    planId: 'pro',
    rateMicros: 25_000,
    capLimits: {
      minMicros: 1_000_000,
      defaultMicros: 25_000_000,
      maxMicros: 100_000_000,
    },
    enabled: false,
    capMicros: null,
    consentedRateMicros: null,
    needsConsent: false,
    metered: true,
    inTrial: false,
    trialEndsAt: null,
    heldOrders: 0,
    period: {
      start: '2026-12-01',
      end: '2026-12-31T00:00:00.000Z',
      count: 0,
      micros: 0,
      allowanceUsed: 100,
      allowanceLimit: 1000,
      ...period,
    },
    promptDismissedAt: null,
    ...overrides,
  }
}
