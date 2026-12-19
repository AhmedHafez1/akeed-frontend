'use client'

import { useCallback } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { queryKeys } from './keys'

/**
 * Things that happen to a merchant's data, named by what happened rather than
 * by which screen should repaint.
 */
export type DomainEvent =
  /** The backend accepted a manual order (202). Its verification may not exist yet. */
  | 'order.created'
  /** An accepted order's verification now exists, so its credit is held. */
  | 'order.materialized'
  /**
   * That verification left `pending`: WhatsApp accepted the send (the held
   * credit is posted) or refused it (the hold is released).
   */
  | 'order.dispatched'
  /** An accepted order was never seen to materialize within the reconcile window. */
  | 'order.reconcileExpired'
  | 'verification.canceled'
  /** The merchant confirmed an order by hand from the dashboard. */
  | 'verification.confirmed'
  | 'verification.retried'
  /** The merchant sent the confirmation for an order held as a possible duplicate. */
  | 'verification.holdReleased'
  /** The merchant held an order not sent yet, or asked it for a deposit. */
  | 'verification.held'
  /** The merchant kept an order out of the automatic cancellation, or let it back in. */
  | 'verification.autoCancelChanged'
  /** The merchant asked for a failed store update to be tried again. */
  | 'verification.storeSyncRetried'
  /**
   * The merchant settled a change request, or asked for an updated
   * confirmation; or the server said the customer settled it first.
   */
  | 'verification.changeRequestChanged'
  /** The merchant marked a delivery request or an unreached customer done. */
  | 'verification.shippingResolved'
  /**
   * The merchant decided on a deposit (accepted, rejected, skipped, canceled,
   * retried or confirmed the COD amount), or the server said it changed first.
   * A new-receipt request uses a message.
   */
  | 'verification.depositDecided'
  | 'verification.testSent'
  | 'credits.purchased'
  /** A file import was uploaded, re-mapped, changed or discarded. Nothing was sent. */
  | 'orderImport.changed'
  /**
   * An import finished creating its held orders. Unlike a manual order, those
   * orders are listable the moment they exist -- held, not waiting on a
   * worker -- so the lists can be refreshed straight away.
   */
  | 'orderImport.committed'
  /**
   * The merchant started (or resumed) sending an import's held orders. They
   * now move through the shared verification lifecycle and spend credits.
   */
  | 'orderImport.started'
  /**
   * More of a started import's sends got an outcome (sent or failed), so its
   * rows in the lists changed status and credits were posted or released.
   */
  | 'orderImport.progressed'

/**
 * The only place that knows the cross-screen consequences of a change.
 *
 * A mutation emits the event; it never names the dashboard, the sidebar or the
 * billing page. Invalidation refetches mounted queries immediately and marks
 * unmounted ones stale, so a screen opened later reads fresh data too.
 */
const AFFECTED_QUERIES: Record<DomainEvent, ReadonlyArray<QueryKey>> = {
  // Lists and stats are left alone on acceptance: a worker creates the
  // verification after the 202, so a refetch now would come back without it.
  // The optimistic row stands in until `order.materialized` refreshes them.
  // The first real order ends the standalone dashboard's first run.
  'order.created': [
    queryKeys.verifications.pageContext(),
    queryKeys.billing.summary(),
    queryKeys.onboarding.state(),
  ],
  'order.materialized': [queryKeys.verifications.all, queryKeys.billing.all],
  'order.dispatched': [queryKeys.verifications.all, queryKeys.billing.all],
  'order.reconcileExpired': [
    queryKeys.verifications.all,
    queryKeys.billing.all,
  ],
  'verification.canceled': [queryKeys.verifications.all],
  'verification.confirmed': [queryKeys.verifications.all],
  'verification.storeSyncRetried': [queryKeys.verifications.all],
  'verification.changeRequestChanged': [queryKeys.verifications.all],
  'verification.shippingResolved': [queryKeys.verifications.all],
  'verification.depositDecided': [
    queryKeys.verifications.all,
    queryKeys.billing.all,
  ],
  'verification.autoCancelChanged': [queryKeys.verifications.all],
  'verification.held': [queryKeys.verifications.all],
  'verification.holdReleased': [
    queryKeys.verifications.all,
    queryKeys.billing.summary(),
  ],
  'verification.retried': [
    queryKeys.verifications.all,
    queryKeys.billing.summary(),
  ],
  'verification.testSent': [
    queryKeys.verifications.all,
    queryKeys.billing.summary(),
  ],
  // An import's start quote reads the balance, so it re-quotes too.
  'credits.purchased': [
    queryKeys.billing.all,
    queryKeys.verifications.pageContext(),
    queryKeys.orderImports.all,
  ],
  'orderImport.changed': [queryKeys.orderImports.all],
  'orderImport.committed': [
    queryKeys.orderImports.all,
    queryKeys.verifications.all,
    queryKeys.billing.all,
  ],
  'orderImport.started': [
    queryKeys.onboarding.state(),
    queryKeys.orderImports.all,
    queryKeys.verifications.all,
    queryKeys.billing.all,
  ],
  // The batch detail already polled its way here; only the others repaint.
  'orderImport.progressed': [
    queryKeys.verifications.all,
    queryKeys.billing.all,
  ],
}

export function useEmitDomainEvent() {
  const queryClient = useQueryClient()

  return useCallback(
    (event: DomainEvent) =>
      Promise.all(
        AFFECTED_QUERIES[event].map((queryKey) =>
          queryClient.invalidateQueries({
            queryKey,
            // A row action updates the affected item directly. Inactive views
            // still need fresh data when the merchant opens them later.
            ...(event.startsWith('verification.') &&
            queryKey === queryKeys.verifications.all
              ? { refetchType: 'none' as const }
              : {}),
          })
        )
      ).then(() => undefined),
    [queryClient]
  )
}
