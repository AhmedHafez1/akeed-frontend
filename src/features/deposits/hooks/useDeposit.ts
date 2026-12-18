'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createLogger } from '@/shared/lib/logger'
import { useRowEvent } from '@/features/dashboard/api/verificationProgress'
import { queryKeys } from '@/shared/query/keys'
import {
  decideDeposit,
  depositDecisionError,
  fetchDeposit,
  fetchReceiptLink,
  isTransportFailure,
  type DepositDecisionError,
} from '../api/depositApi'
import {
  isDepositSyncPending,
  type DepositAction,
  type DepositDetail,
} from '../model/deposit.model'

const logger = createLogger('Deposits')

/**
 * One order's deposit, while its details are open. While Shopify is being
 * updated it is checked every 2 seconds; when the update ends, the affected
 * order is checked so the row's status follows without a reload.
 */
export function useDeposit(verificationId: string | null) {
  const emitDomainEvent = useRowEvent()
  const query = useQuery({
    queryKey: queryKeys.verifications.deposit(verificationId ?? ''),
    queryFn: () => fetchDeposit(verificationId as string),
    enabled: Boolean(verificationId),
    staleTime: 0,
    refetchInterval: ({ state: { data } }) =>
      isDepositSyncPending(data) ? 2_000 : false,
  })
  const hasDeposit = Boolean(query.data)
  const updating = isDepositSyncPending(query.data)
  const updatingId = useRef<string | null>(null)
  useEffect(() => {
    if (
      verificationId &&
      updatingId.current === verificationId &&
      hasDeposit &&
      !updating
    )
      emitDomainEvent('verification.depositDecided', verificationId)
    updatingId.current = updating ? verificationId : null
  }, [emitDomainEvent, hasDeposit, updating, verificationId])
  return query
}

export type DepositDecisionOutcome =
  | { ok: true; deposit: DepositDetail }
  | { ok: false; error: DepositDecisionError }

/**
 * Sends one decision with the revision the merchant looked at. A decision
 * that failed in transport keeps its idempotency key, so trying again cannot
 * apply it twice; any answer from the server retires the key. A conflict
 * refreshes the deposit so the merchant reviews it before choosing again.
 */
export function useDepositDecision(verificationId: string) {
  const queryClient = useQueryClient()
  const emitDomainEvent = useRowEvent()
  const pending = useRef<{
    action: DepositAction
    revision: number
    key: string
  } | null>(null)
  const [deciding, setDeciding] = useState<DepositAction | null>(null)

  const decide = useCallback(
    async (
      action: DepositAction,
      expectedRevision: number
    ): Promise<DepositDecisionOutcome> => {
      const reuse =
        pending.current?.action === action &&
        pending.current.revision === expectedRevision
      const key = reuse ? pending.current!.key : crypto.randomUUID()
      pending.current = { action, revision: expectedRevision, key }
      setDeciding(action)
      try {
        const deposit = await decideDeposit(verificationId, {
          action,
          expectedRevision,
          idempotencyKey: key,
        })
        pending.current = null
        queryClient.setQueryData(
          queryKeys.verifications.deposit(verificationId),
          deposit
        )
        emitDomainEvent('verification.depositDecided', verificationId)
        return { ok: true, deposit }
      } catch (error) {
        if (!isTransportFailure(error)) pending.current = null
        const kind = depositDecisionError(error)
        if (kind === 'conflict' || kind === 'gone') {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.verifications.deposit(verificationId),
          })
          emitDomainEvent('verification.depositDecided', verificationId)
        } else logger.error('Deposit decision failed', { action, kind })
        return { ok: false, error: kind }
      } finally {
        setDeciding(null)
      }
    },
    [emitDomainEvent, queryClient, verificationId]
  )

  return { decide, deciding }
}

export type ReceiptLinkState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'unavailable' }

/**
 * The receipt file's signed link, asked for only when the merchant opens
 * the receipt. It lives in this hook's state and is dropped on close: it is
 * never written to the query cache or a log.
 */
export function useReceiptLink(
  verificationId: string,
  receiptId: string | null
) {
  const [state, setState] = useState<ReceiptLinkState>({ status: 'idle' })
  const requested = useRef<string | null>(null)

  const load = useCallback(async () => {
    if (!receiptId) return
    requested.current = receiptId
    setState({ status: 'loading' })
    try {
      const link = await fetchReceiptLink(verificationId, receiptId)
      if (requested.current === receiptId)
        setState({ status: 'ready', url: link.url })
    } catch {
      // The message carries no link; nothing about the URL is logged.
      if (requested.current === receiptId) setState({ status: 'unavailable' })
    }
  }, [receiptId, verificationId])

  const clear = useCallback(() => {
    requested.current = null
    setState({ status: 'idle' })
  }, [])

  return { state, load, clear }
}
