'use client'

import { useMutation } from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/http'
import { useEmitDomainEvent } from '@/shared/query/domainEvents'
import type {
  CancelOrderResponse,
  OutcomeSyncRetryResponse,
} from '@/shared/types/commerce-outcome.model'
import { retryManualOrderVerification } from '@/features/orders/api/manualOrderApi'

export interface SendTestVerificationResponse {
  success: boolean
  skipped?: boolean
  reason?: string
}

/*
 * Row actions own only the request and the event it causes. Which screens
 * repaint afterwards is decided once, in `shared/query/domainEvents`. The
 * events are emitted without being returned so a caller's success feedback
 * does not wait for every affected query to finish refetching.
 */

export function useCancelVerificationMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<CancelOrderResponse>(
        `/api/verifications/${verificationId}/cancel`
      ),
    onSuccess: () => {
      void emitDomainEvent('verification.canceled')
    },
  })
}

/**
 * Keeps one order out of the automatic cancellation (`exclude`), or lets it
 * back in (`include`). The list is refreshed whatever the answer.
 */
export function useAutoCancelExclusionMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: ({
      verificationId,
      action,
    }: {
      verificationId: string
      action: 'exclude' | 'include'
    }) =>
      api.post<{ verificationId: string; excluded: boolean }>(
        `/api/verifications/${encodeURIComponent(verificationId)}/auto-cancel/${action}`
      ),
    onSettled: () => {
      void emitDomainEvent('verification.autoCancelChanged')
    },
  })
}

export function useRetryVerificationMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    // Retry is addressed to the order, not the verification: the backend
    // reopens the failed verification rather than creating a second one.
    mutationFn: (orderId: string) => retryManualOrderVerification(orderId),
    onSuccess: () => {
      void emitDomainEvent('verification.retried')
    },
  })
}

/**
 * Asks the server to tell the store again about a result it failed to take.
 * The list is refreshed whatever the answer: a refused retry still says why.
 */
export function useRetryOutcomeSyncMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<OutcomeSyncRetryResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/outcome-sync/retry`
      ),
    onSettled: () => {
      void emitDomainEvent('verification.storeSyncRetried')
    },
  })
}

export function useSendTestVerificationMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: (customerPhone: string) =>
      api.post<SendTestVerificationResponse>('/api/verifications/test', {
        customerPhone,
      }),
    // A skipped test still answers 2xx and may have changed usage state.
    onSuccess: () => {
      void emitDomainEvent('verification.testSent')
    },
  })
}

export interface ConfirmVerificationResponse {
  success: true
  verificationId: string
  status: 'confirmed'
  alreadyConfirmed?: boolean
}

/**
 * The merchant confirms an order by hand. The server runs the same path as a
 * customer's confirm reply, so the store gets the same tag.
 */
export function useConfirmVerificationMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<ConfirmVerificationResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/confirm`
      ),
    onSuccess: () => {
      void emitDomainEvent('verification.confirmed')
    },
  })
}

export interface ReleaseHeldOrderResponse {
  success: true
  verificationId: string
  /** Where the order went: sent, waiting for its send time, or for capacity. */
  status: string
}

/**
 * Sends the confirmation for an order held as a possible duplicate. It then
 * follows the normal send rules (send delay, quiet hours, capacity).
 */
export function useReleaseHeldOrderMutation() {
  const emitDomainEvent = useEmitDomainEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<ReleaseHeldOrderResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/hold/release`
      ),
    onSettled: () => {
      void emitDomainEvent('verification.holdReleased')
    },
  })
}

/** Which message a refused release shows. */
export function releaseHeldErrorKey(
  error: unknown
): 'notOnHold' | 'tryAgain' | 'readOnly' | 'generic' {
  if (!(error instanceof ApiError)) return 'generic'
  if (error.code === 'VERIFICATION_NOT_ON_HOLD') return 'notOnHold'
  if (error.code === 'VERIFICATION_HOLD_RELEASE_FAILED') return 'tryAgain'
  if (error.status === 403) return 'readOnly'
  return 'generic'
}
