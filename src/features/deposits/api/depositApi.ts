'use client'

import { api } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/http'
import type {
  DepositAction,
  DepositDetail,
  DepositReceiptLink,
} from '../model/deposit.model'

const base = (verificationId: string) =>
  `/api/verifications/${encodeURIComponent(verificationId)}/deposit`

/** GET /api/verifications/:id/deposit */
export function fetchDeposit(verificationId: string): Promise<DepositDetail> {
  return api.get<DepositDetail>(base(verificationId), { cache: 'no-store' })
}

/**
 * A short-lived link to the receipt file. Asked for only when the merchant
 * opens the receipt, kept in component state, never cached or logged.
 */
export function fetchReceiptLink(
  verificationId: string,
  receiptId: string
): Promise<DepositReceiptLink> {
  return api.get<DepositReceiptLink>(
    `${base(verificationId)}/receipts/${encodeURIComponent(receiptId)}`,
    { cache: 'no-store' }
  )
}

export interface DepositDecision {
  action: DepositAction
  expectedRevision: number
  /** UUID v4, the same on every transport retry of one decision. */
  idempotencyKey: string
}

/** POST /api/verifications/:id/deposit/actions → the updated deposit. */
export function decideDeposit(
  verificationId: string,
  decision: DepositDecision
): Promise<DepositDetail> {
  return api.post<DepositDetail>(`${base(verificationId)}/actions`, decision)
}

export type DepositDecisionError = 'conflict' | 'readOnly' | 'gone' | 'generic'

/** What a failed decision tells the merchant. */
export function depositDecisionError(error: unknown): DepositDecisionError {
  if (!(error instanceof ApiError)) return 'generic'
  if (error.code === 'DEPOSIT_STATE_CONFLICT') return 'conflict'
  if (error.code === 'VERIFICATION_ROLE_REQUIRED' || error.status === 403)
    return 'readOnly'
  if (error.code === 'DEPOSIT_NOT_FOUND') return 'gone'
  return 'generic'
}

/** A network failure or a server error: the same decision may be sent again. */
export function isTransportFailure(error: unknown): boolean {
  return (
    !(error instanceof ApiError) || error.status === 0 || error.status >= 500
  )
}
