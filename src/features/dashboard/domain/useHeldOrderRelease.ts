'use client'

import { useCallback } from 'react'
import { useTranslations } from 'next-intl'
import {
  releaseHeldErrorKey,
  useReleaseHeldOrderMutation,
} from '../api/verificationMutations'

/**
 * "Send confirmation" for an order held as a possible duplicate. The skin says
 * how a message is shown (an App Bridge toast, or the standalone notice).
 */
export function useHeldOrderRelease({
  onDone,
  onError,
}: {
  onDone: (message: string) => void
  onError: (message: string) => void
}) {
  const t = useTranslations('dashboard.duplicate')
  const mutation = useReleaseHeldOrderMutation()
  const { mutateAsync } = mutation
  const release = useCallback(
    async (target: { verificationId: string; orderLabel: string }) => {
      try {
        await mutateAsync(target.verificationId)
        onDone(t('sent', { order: target.orderLabel }))
      } catch (error) {
        onError(t(`errors.${releaseHeldErrorKey(error)}`))
      }
    },
    [mutateAsync, onDone, onError, t]
  )
  return {
    release,
    /** The order being sent, so only its control shows progress. */
    pendingId: mutation.isPending ? (mutation.variables ?? null) : null,
  }
}
