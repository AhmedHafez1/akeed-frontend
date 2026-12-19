'use client'

import { useCallback } from 'react'
import { useTranslations } from 'next-intl'
import {
  riskyActionErrorKey,
  useHoldUnsentOrderMutation,
  useRequestDepositMutation,
} from '../api/verificationMutations'

export interface RiskyActionTarget {
  verificationId: string
  orderLabel: string
  /** A held order is sent by Ask for deposit; a scheduled one keeps its time. */
  onHold: boolean
}

/**
 * "Hold" and "Ask for deposit" for an order not sent yet. The skin says how a
 * message is shown (an App Bridge toast, or the standalone notice).
 */
export function useRiskyOrderActions({
  onDone,
  onError,
}: {
  onDone: (message: string) => void
  onError: (message: string) => void
}) {
  const t = useTranslations('dashboard.risky')
  const holdMutation = useHoldUnsentOrderMutation()
  const depositMutation = useRequestDepositMutation()
  const { mutateAsync: holdAsync } = holdMutation
  const { mutateAsync: depositAsync } = depositMutation

  const hold = useCallback(
    async (target: RiskyActionTarget) => {
      try {
        await holdAsync(target.verificationId)
        onDone(t('held', { order: target.orderLabel }))
      } catch (error) {
        onError(t(`errors.${riskyActionErrorKey(error)}`))
      }
    },
    [holdAsync, onDone, onError, t]
  )

  const requestDeposit = useCallback(
    async (target: RiskyActionTarget) => {
      try {
        await depositAsync(target.verificationId)
        onDone(
          t(target.onHold ? 'depositSent' : 'depositScheduled', {
            order: target.orderLabel,
          })
        )
      } catch (error) {
        onError(t(`errors.${riskyActionErrorKey(error)}`))
      }
    },
    [depositAsync, onDone, onError, t]
  )

  const pendingId = holdMutation.isPending
    ? (holdMutation.variables ?? null)
    : depositMutation.isPending
      ? (depositMutation.variables ?? null)
      : null

  return {
    hold,
    requestDeposit,
    /** The order being changed, so only its control shows progress. */
    pendingId,
  }
}
