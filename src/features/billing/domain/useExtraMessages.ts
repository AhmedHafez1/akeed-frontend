'use client'

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { queryKeys } from '@/shared/query/keys'
import {
  dismissExtraMessagesPrompt,
  fetchExtraMessages,
  updateExtraMessages,
} from '../api/extraMessagesApi'
import type { ExtraMessagesView } from './extraMessages'

export function extraMessagesOptions() {
  return queryOptions({
    queryKey: queryKeys.billing.extraMessages(),
    queryFn: ({ signal }) => fetchExtraMessages(signal),
    staleTime: 30_000,
  })
}

/**
 * A Shopify store's extra messages: the view, and the switch, cap and
 * "Maybe later" changes. Each change stores the server's new view; switching
 * on also refreshes the dashboard and settings, since held orders start to
 * send and usage moves.
 */
export function useExtraMessages(options: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient()
  const query = useQuery({
    ...extraMessagesOptions(),
    enabled: options.enabled ?? true,
  })
  const store = (view: ExtraMessagesView) =>
    queryClient.setQueryData(queryKeys.billing.extraMessages(), view)
  const update = useMutation({
    mutationFn: updateExtraMessages,
    onSuccess: (view) => {
      store(view)
      void queryClient.invalidateQueries({
        queryKey: queryKeys.verifications.all,
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings.all })
    },
  })
  const dismiss = useMutation({
    mutationFn: dismissExtraMessagesPrompt,
    onSuccess: store,
  })
  return {
    view: query.data ?? null,
    isLoading: query.isPending && query.fetchStatus !== 'idle',
    isError: query.isError,
    retry: () => void query.refetch(),
    switchOn: (capMicros: number) =>
      update.mutateAsync({ enabled: true, capMicros }),
    switchOff: () => update.mutateAsync({ enabled: false }),
    isSaving: update.isPending,
    dismissPrompt: () => dismiss.mutate(),
  }
}
