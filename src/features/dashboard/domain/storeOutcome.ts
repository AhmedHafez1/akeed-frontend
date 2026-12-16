import type { VerificationItem } from '../model/dashboard.model'
import { remoteSyncView } from './remoteSync'

/**
 * The store's side of a row's result, for the one status badge the table
 * shows: a line for the badge's tooltip, and whether the store update failed
 * (an amber warning icon beside the badge, explained on its own).
 *
 * `line` and `warning` are message keys with their namespace, so each skin
 * words them with its own translator.
 */
export interface StoreOutcome {
  /** Sentences added to the status tooltip. */
  line?: StoreOutcomeText[]
  /** Why the store could not be updated; present only on a failure. */
  warning?: StoreOutcomeText[]
}

export interface StoreOutcomeText {
  namespace: 'customerCancellation' | 'dashboard.table.storeSync'
  key: string
}

/** Shopify cancellation codes worded by `customerCancellation.reasons`. */
const CANCELLATION_REASONS = {
  paid: 'paid',
  fulfilled: 'fulfilled',
  fulfillment_in_progress: 'fulfilled',
  not_cod: 'notCod',
  status_not_writable: 'unavailable',
  order_not_found: 'unavailable',
  connection_incomplete: 'connection',
  credentials_rejected: 'connection',
  source_unavailable: 'unavailable',
  remote_rejected: 'rejected',
  platform_confirmation_timeout: 'unverified',
  setting_changed: 'settingChanged',
} as const

export type ShopifyCancellationVerification = Pick<
  VerificationItem,
  | 'platform'
  | 'status'
  | 'cancellation_source'
  | 'cancellation_operation'
  | 'customer_cancellation'
>

export function isShopifyNoReplyCancellation(
  verification: ShopifyCancellationVerification
): boolean {
  return (
    verification.platform === 'shopify' &&
    verification.status === 'canceled' &&
    verification.cancellation_source === 'automatic_no_reply'
  )
}

/**
 * Whether Shopify canceled the order too: its status, and the reason key
 * (under `customerCancellation.reasons`) for a request that failed or
 * stopped. Null when Akeed asked Shopify for nothing.
 */
export function shopifyCancellationResult(
  verification: ShopifyCancellationVerification
): {
  status: 'pending' | 'verified' | 'failed' | 'stopped'
  reason: string
} | null {
  const result =
    isShopifyNoReplyCancellation(verification) &&
    verification.cancellation_operation?.status === 'applied'
      ? { status: 'verified' as const, reason: null }
      : verification.customer_cancellation
  if (!result) return null
  const reason =
    result.reason && Object.hasOwn(CANCELLATION_REASONS, result.reason)
      ? CANCELLATION_REASONS[result.reason as keyof typeof CANCELLATION_REASONS]
      : 'unavailable'
  return { status: result.status, reason }
}

/** Embedded rows: Shopify's cancellation, when Akeed requested one. */
export function shopifyStoreOutcome(
  row: ShopifyCancellationVerification
): StoreOutcome {
  const result = shopifyCancellationResult(row)
  if (!result) return {}
  const ns = 'customerCancellation' as const
  if (result.status === 'failed') {
    return {
      warning: [
        { namespace: ns, key: 'status.failed' },
        { namespace: ns, key: `reasons.${result.reason}` },
      ],
    }
  }
  return {
    line: [
      { namespace: ns, key: `status.${result.status}` },
      ...(result.status === 'stopped'
        ? [{ namespace: ns, key: `reasons.${result.reason}` }]
        : []),
    ],
  }
}

/** Standalone rows: whether the connected store has the result. */
export function remoteStoreOutcome(
  row: Pick<VerificationItem, 'remote_sync'>
): StoreOutcome {
  const view = remoteSyncView(row)
  if (!view) return {}
  const ns = 'dashboard.table.storeSync' as const
  if (view.state === 'failed') {
    return {
      warning: [
        { namespace: ns, key: view.labelKey },
        ...(view.guidanceKey ? [{ namespace: ns, key: view.guidanceKey }] : []),
      ],
    }
  }
  return { line: [{ namespace: ns, key: view.labelKey }] }
}
