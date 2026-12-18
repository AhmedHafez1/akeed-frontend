'use client'

import { AWAITING_POLL_INTERVAL_MS } from './confirmationsPolling'
import { applyProgress, reconcileRow } from '../api/verificationProgress'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createLogger } from '@/shared/lib/logger'
import { ApiError } from '@/shared/lib/http'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'
import type { VerificationItem } from '../model/dashboard.model'

export type MessageMode = 'unread' | 'any'
const keys = queryKeys.verifications
const logger = createLogger('CustomerMessages')

export function useMessageFilter() {
  const [mode, setMode] = useState<MessageMode>()
  const scroll = useRef<{ page: number; table: number } | null>(null)
  const client = useQueryClient()
  const summary = useQuery({
    queryKey: keys.messageSummary,
    queryFn: ({ signal }) =>
      api.get<{ unread_count: number; latest_received_at: string | null }>(
        '/api/verifications/customer-messages/summary',
        { signal, cache: 'no-store' }
      ),
    refetchInterval: AWAITING_POLL_INTERVAL_MS,
    refetchOnWindowFocus: 'always',
    gcTime: 0,
    retry: 1,
  })
  const previous = useRef(summary.data)
  useEffect(() => {
    if (
      !mode &&
      previous.current &&
      summary.data &&
      previous.current.latest_received_at !== summary.data.latest_received_at
    )
      void client.invalidateQueries({ queryKey: keys.lists() })
    previous.current = summary.data
  }, [client, mode, summary.data])
  const table = () =>
    document.querySelector<HTMLElement>('[data-confirmations-scroll]')
  useEffect(() => {
    if (mode || !scroll.current) return
    const saved = scroll.current
    const frame = requestAnimationFrame(() => {
      if (saved.page) window.scrollTo(0, saved.page)
      const root = table()
      if (root) root.scrollTop = saved.table
      scroll.current = null
    })
    return () => cancelAnimationFrame(frame)
  }, [mode])
  function change(next?: MessageMode) {
    if (!mode && next)
      scroll.current = { page: window.scrollY, table: table()?.scrollTop ?? 0 }
    const root = table()
    if (next && root) root.scrollTop = 0
    if (!next)
      document
        .querySelector<HTMLElement>('[data-message-header]')
        ?.focus({ preventScroll: true })
    setMode(next)
  }
  function controls(clearSearch: () => void) {
    return {
      mode,
      summary,
      change: (next?: MessageMode) => {
        if (mode && !next) clearSearch()
        change(next)
      },
    }
  }
  return { mode, controls }
}

// Keep an originating order available even if acknowledging its last unread
// message removes the order from the filtered result.
export function useCustomerMessages(
  rows: VerificationItem[],
  detailsId: string | null
) {
  const client = useQueryClient()
  const [active, setActive] = useState<VerificationItem | null>(null)
  const [origin, setOrigin] = useState<VerificationItem | null>(null)
  const [failed, setFailed] = useState(false)
  const live = rows.find((row) => row.id === detailsId)
  const detailsRow = active
    ? null
    : (live ?? (origin?.id === detailsId ? origin : null))
  function open(row: VerificationItem) {
    setOrigin(detailsId === row.id ? row : null)
    setActive(row)
  }
  function closeOrigin() {
    setOrigin(null)
  }
  async function close(ids: string[]) {
    const row = active
    setActive(null)
    if (!row || !ids.length) return
    setFailed(false)
    try {
      for (let start = 0; start < ids.length; start += 100) {
        const ack = () =>
          api.post('/api/verifications/' + row.id + '/customer-messages/read', {
            message_ids: ids.slice(start, start + 100),
          })
        try {
          await ack()
        } catch (error) {
          if (error instanceof ApiError && error.status < 500) throw error
          await ack()
        }
      }
      const queryKey = keys.messageSummary
      await client.cancelQueries({ queryKey })
      client.setQueryData<{
        unread_count: number
        latest_received_at: string | null
      }>(queryKey, (old) =>
        old
          ? { ...old, unread_count: Math.max(0, old.unread_count - ids.length) }
          : old
      )
      applyProgress(client, {
        data: [],
        local: {
          id: row.id,
          patch: (old) =>
            old.customer_messages
              ? {
                  ...old,
                  customer_messages: {
                    ...old.customer_messages,
                    unread_count: Math.max(
                      0,
                      old.customer_messages.unread_count - ids.length
                    ),
                  },
                }
              : old,
        },
      })
      setOrigin((old) =>
        old?.id === row.id && old.customer_messages
          ? {
              ...old,
              customer_messages: {
                ...old.customer_messages,
                unread_count: Math.max(
                  0,
                  old.customer_messages.unread_count - ids.length
                ),
              },
            }
          : old
      )
    } catch (error) {
      logger.warn('Read acknowledgement failed', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })
      setFailed(true)
      void client.invalidateQueries({ queryKey: keys.messageSummary })
      await reconcileRow(client, row.id)
    } finally {
      // Acknowledging the last message can remove the focused row.
      requestAnimationFrame(() => {
        if (
          document.activeElement === document.body &&
          !document.querySelector('[role="dialog"]')
        )
          document
            .querySelector<HTMLElement>('[data-message-header]')
            ?.focus({ preventScroll: true })
      })
    }
  }
  return {
    open,
    active: rows.find((row) => row.id === active?.id) ?? active,
    close,
    detailsRow,
    closeOrigin,
    failed,
  }
}
