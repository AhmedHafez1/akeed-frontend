'use client'

import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http'
import type { MessageLanguage } from '@/shared/lib/messageLanguage'
import { queryKeys } from '@/shared/query/keys'
import { previewDepositMessage } from '../api/settingsApi'
import {
  depositPayloadFromForm,
  type DepositFormValues,
} from './depositSettings'

const PREVIEW_DEBOUNCE_MS = 400

export type DepositPreviewProblem = 'incomplete' | 'unavailable'

/**
 * The deposit request for the form as it stands, filled by the server for a
 * sample order. Typing waits a moment before asking again; the last good
 * preview stays on screen meanwhile. Nothing is saved or sent.
 */
export function useDepositPreview(
  form: DepositFormValues | undefined,
  language: MessageLanguage
) {
  const draft = form ? JSON.stringify(depositPayloadFromForm(form)) : null
  const [settled, setSettled] = useState(draft)

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSettled(draft),
      PREVIEW_DEBOUNCE_MS
    )
    return () => window.clearTimeout(timer)
  }, [draft])

  const query = useQuery({
    queryKey: queryKeys.settings.depositPreview(settled ?? '', language),
    queryFn: () =>
      previewDepositMessage(
        JSON.parse(settled as string) as ReturnType<
          typeof depositPayloadFromForm
        >,
        language
      ),
    enabled: settled !== null,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  })

  const problem: DepositPreviewProblem | null = query.isError
    ? query.error instanceof ApiError &&
      (query.error.code === 'SETTINGS_DEPOSIT_AMOUNT_INVALID' ||
        query.error.code === 'SETTINGS_DEPOSIT_PAYEE_REQUIRED' ||
        query.error.code === 'SETTINGS_DEPOSIT_INVALID' ||
        query.error.code === 'SETTINGS_DEPOSIT_LINK_INVALID')
      ? 'incomplete'
      : 'unavailable'
    : null

  return {
    preview: query.isError ? undefined : query.data,
    problem,
    isLoading: query.isPending && settled !== null,
  }
}
