import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'

export const OUTBOUND_WEBHOOK_EVENTS = [
  'order.confirmed',
  'order.canceled',
] as const

export type OutboundWebhookEvent = (typeof OUTBOUND_WEBHOOK_EVENTS)[number]

/** The endpoint as the API returns it. Never the secret, only its end. */
export interface OutboundWebhookConfig {
  url: string
  enabled: boolean
  events: string[]
  secretLast4: string
  secretRotatedAt: string
  createdAt: string
  updatedAt: string
}

export interface OutboundWebhookDelivery {
  id: string
  type: string
  /** The integrator's order reference; null for a test. */
  orderReference: string | null
  state: 'pending' | 'delivering' | 'delivered' | 'failed' | 'skipped'
  attempts: number
  lastStatusCode: number | null
  lastErrorCode: string | null
  createdAt: string
  lastAttemptAt: string | null
  nextAttemptAt: string | null
  deliveredAt: string | null
}

export interface SaveOutboundWebhookInput {
  url: string
  enabled: boolean
  events: OutboundWebhookEvent[]
}

/** `signingSecret` is present only on the save that creates the endpoint. */
export interface SavedOutboundWebhook {
  config: OutboundWebhookConfig
  signingSecret?: string
}

export interface OutboundWebhookTestResult {
  eventId: string
  delivered: boolean
  statusCode: number | null
  errorCode: string | null
}

const BASE = '/api/outbound-webhooks'
const DELIVERIES_SHOWN = 10

export function outboundWebhookOptions(enabled: boolean) {
  return queryOptions({
    queryKey: queryKeys.outboundWebhooks.config(),
    queryFn: ({ signal }) =>
      api.get<{ config: OutboundWebhookConfig | null }>(BASE, { signal }),
    enabled,
  })
}

export function outboundWebhookDeliveriesOptions(enabled: boolean) {
  return queryOptions({
    queryKey: queryKeys.outboundWebhooks.deliveries(),
    queryFn: ({ signal }) =>
      api.get<{ deliveries: OutboundWebhookDelivery[] }>(
        `${BASE}/deliveries?limit=${DELIVERIES_SHOWN}`,
        { signal }
      ),
    enabled,
  })
}

function useInvalidateWebhooks() {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.outboundWebhooks.all })
}

/**
 * Creates or updates the endpoint. `gcTime: 0` drops the settled mutation,
 * and with it a new secret, from the cache as soon as nothing observes it.
 */
export function useSaveOutboundWebhookMutation() {
  const invalidate = useInvalidateWebhooks()
  return useMutation({
    mutationFn: (input: SaveOutboundWebhookInput) =>
      api.put<SavedOutboundWebhook>(BASE, input),
    gcTime: 0,
    onSettled: invalidate,
  })
}

export function useRotateOutboundWebhookSecretMutation() {
  const invalidate = useInvalidateWebhooks()
  return useMutation({
    mutationFn: () =>
      api.post<{ config: OutboundWebhookConfig; signingSecret: string }>(
        `${BASE}/rotate-secret`,
        {}
      ),
    gcTime: 0,
    onSettled: invalidate,
  })
}

export function useRemoveOutboundWebhookMutation() {
  const invalidate = useInvalidateWebhooks()
  return useMutation({
    mutationFn: () => api.delete<void>(BASE),
    onSettled: invalidate,
  })
}

export function useTestOutboundWebhookMutation() {
  const invalidate = useInvalidateWebhooks()
  return useMutation({
    mutationFn: () => api.post<OutboundWebhookTestResult>(`${BASE}/test`, {}),
    onSettled: invalidate,
  })
}
