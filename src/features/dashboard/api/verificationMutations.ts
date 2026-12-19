'use client'

import { useMutation } from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/http'
import { outcomeChange, useRowEvent } from './verificationProgress'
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
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<CancelOrderResponse>(
        `/api/verifications/${verificationId}/cancel`
      ),
    onSettled: (result, _error, target) => {
      emitDomainEvent(
        'verification.canceled',
        target,
        result?.status === 'canceled' && !result.alreadyCanceled
          ? outcomeChange(target, result.status, result.operation)
          : undefined
      )
    },
  })
}

/**
 * Keeps one order out of the automatic cancellation (`exclude`), or lets it
 * back in (`include`). Only that row is checked whatever the answer.
 */
export function useAutoCancelExclusionMutation() {
  const emitDomainEvent = useRowEvent()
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
    onSettled: (result, _error, target) => {
      emitDomainEvent(
        'verification.autoCancelChanged',
        target.verificationId,
        result?.excluded
          ? {
              id: target.verificationId,
              patch: (old) => ({
                ...old,
                auto_cancel: {
                  state: 'stopped',
                  scheduled_for: null,
                  reason: null,
                  excluded: true,
                  late_reply: false,
                },
              }),
            }
          : undefined
      )
    },
  })
}

export function useRetryVerificationMutation() {
  const emitDomainEvent = useRowEvent()
  return useMutation({
    // Retry is addressed to the order, not the verification: the backend
    // reopens the failed verification rather than creating a second one.
    mutationFn: (orderId: string) => retryManualOrderVerification(orderId),
    onSettled: (result) => {
      emitDomainEvent(
        'verification.retried',
        result?.verificationId ??
          result?.lifecycle?.verification_id ??
          undefined
      )
    },
  })
}

/**
 * Asks the server to tell the store again about a result it failed to take.
 * The row is checked even after a refusal so it can show the reason.
 */
export function useRetryOutcomeSyncMutation() {
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<OutcomeSyncRetryResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/outcome-sync/retry`
      ),
    onSettled: (result, _error, target) => {
      emitDomainEvent(
        'verification.storeSyncRetried',
        target,
        result
          ? {
              id: target,
              patch: (old) => ({ ...old, remote_sync: result.remote_sync }),
            }
          : undefined
      )
    },
  })
}

export function useSendTestVerificationMutation() {
  const emitDomainEvent = useRowEvent()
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
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<ConfirmVerificationResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/confirm`
      ),
    onSettled: (result, _error, target) => {
      emitDomainEvent(
        'verification.confirmed',
        target,
        result?.status === 'confirmed' && !result.alreadyConfirmed
          ? outcomeChange(target, result.status)
          : undefined
      )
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
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<ReleaseHeldOrderResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/hold/release`
      ),
    onSettled: (_result, _error, target) => {
      emitDomainEvent('verification.holdReleased', target)
    },
  })
}

export interface HoldUnsentOrderResponse {
  success: true
  verificationId: string
  status: 'on_hold'
}

/** Holds an order not sent yet: nothing is sent until the merchant decides. */
export function useHoldUnsentOrderMutation() {
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<HoldUnsentOrderResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/hold`
      ),
    onSettled: (_result, _error, target) => {
      emitDomainEvent('verification.held', target)
    },
  })
}

export interface RequestDepositResponse {
  success: true
  verificationId: string
  /** `pending` keeps its send time; a held order is sent now. */
  status: string
}

/**
 * Asks the customer for a deposit when they confirm. A held order is sent
 * now; an order waiting for its send time keeps it.
 */
export function useRequestDepositMutation() {
  const emitDomainEvent = useRowEvent()
  return useMutation({
    mutationFn: (verificationId: string) =>
      api.post<RequestDepositResponse>(
        `/api/verifications/${encodeURIComponent(verificationId)}/deposit/request`
      ),
    onSettled: (_result, _error, target) => {
      emitDomainEvent('verification.holdReleased', target)
    },
  })
}

/** Which message a refused Hold or Ask for deposit shows. */
export function riskyActionErrorKey(
  error: unknown
): 'alreadySent' | 'depositUnavailable' | 'tryAgain' | 'readOnly' | 'generic' {
  if (!(error instanceof ApiError)) return 'generic'
  if (
    error.code === 'VERIFICATION_NOT_HOLDABLE' ||
    error.code === 'VERIFICATION_ALREADY_SENT'
  )
    return 'alreadySent'
  if (error.code === 'DEPOSIT_REQUEST_UNAVAILABLE') return 'depositUnavailable'
  if (error.code === 'VERIFICATION_HOLD_RELEASE_FAILED') return 'tryAgain'
  if (error.status === 403) return 'readOnly'
  return 'generic'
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
