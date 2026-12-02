import { ApiError } from '@/shared/lib/http'

/** Backend codes with their own copy under `webhooks.errors`. */
const OUTBOUND_WEBHOOK_ERROR_CODES = [
  'OUTBOUND_WEBHOOK_ROLE_REQUIRED',
  'OUTBOUND_WEBHOOK_URL_INVALID',
  'OUTBOUND_WEBHOOK_URL_NOT_PUBLIC',
  'OUTBOUND_WEBHOOK_NOT_CONFIGURED',
  'OUTBOUND_WEBHOOK_EVENTS_INVALID',
  'OUTBOUND_WEBHOOK_TEST_RATE_LIMITED',
  'OUTBOUND_WEBHOOK_ALREADY_EXISTS',
  'OUTBOUND_WEBHOOK_VALIDATION_FAILED',
] as const

export type OutboundWebhookErrorKey =
  | (typeof OUTBOUND_WEBHOOK_ERROR_CODES)[number]
  | 'RATE_LIMITED'
  | 'generic'

/** Errors that belong under the URL field rather than above the actions. */
export const URL_ERROR_KEYS: readonly OutboundWebhookErrorKey[] = [
  'OUTBOUND_WEBHOOK_URL_INVALID',
  'OUTBOUND_WEBHOOK_URL_NOT_PUBLIC',
]

/** The `webhooks.errors.*` key for a failed webhook request. */
export function outboundWebhookErrorKey(
  error: unknown
): OutboundWebhookErrorKey {
  if (!(error instanceof ApiError)) return 'generic'
  const known = OUTBOUND_WEBHOOK_ERROR_CODES.find((code) => code === error.code)
  if (known) return known
  if (error.status === 403) return 'OUTBOUND_WEBHOOK_ROLE_REQUIRED'
  // The app-wide throttler answers 429 without a code.
  if (error.status === 429) return 'RATE_LIMITED'
  return 'generic'
}
