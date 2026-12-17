'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/http'
import { queryKeys } from '@/shared/query/keys'
import type { RefusedOrderCost } from '../model/dashboard.model'

/** Saves what one refused COD order costs the store, then refreshes the overview. */
export function useSetRefusedOrderCostMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (cost: { amount: number; currency: string }) =>
      api.put<{ cost: RefusedOrderCost }>(
        '/api/savings/refused-order-cost',
        cost
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.verifications.all, 'overview'],
      }),
  })
}

/** Which message a refused save shows. */
export function refusedOrderCostErrorKey(
  error: unknown
): 'invalid' | 'readOnly' | 'generic' {
  if (!(error instanceof ApiError)) return 'generic'
  if (error.status === 403) return 'readOnly'
  if (error.status === 400) return 'invalid'
  return 'generic'
}
