import { api } from '@/shared/lib/auth'
import type { ExtraMessagesView } from '../domain/extraMessages'

const PATH = '/api/onboarding/extra-messages'

export async function fetchExtraMessages(
  signal?: AbortSignal
): Promise<ExtraMessagesView> {
  const { extraMessages } = await api.get<{
    extraMessages: ExtraMessagesView
  }>(PATH, { signal })
  return extraMessages
}

/** Switches on with a cap (agreeing to the plan's rate), or switches off. */
export async function updateExtraMessages(
  request: { enabled: true; capMicros: number } | { enabled: false }
): Promise<ExtraMessagesView> {
  const { extraMessages } = await api.put<{
    extraMessages: ExtraMessagesView
  }>(PATH, request)
  return extraMessages
}

/** Sets the offer aside until the next period ("Maybe later"). */
export async function dismissExtraMessagesPrompt(): Promise<ExtraMessagesView> {
  const { extraMessages } = await api.post<{
    extraMessages: ExtraMessagesView
  }>(`${PATH}/dismiss`)
  return extraMessages
}
