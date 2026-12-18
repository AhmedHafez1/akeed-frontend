'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/lib/auth'
import { ApiError } from '@/shared/lib/http'
import { createLogger } from '@/shared/lib/logger'
import { queryKeys } from '@/shared/query/keys'

export type ReplyCost = { unit: 'credit' | 'message'; amount: number }

/** A refusal shown above the reply box, with the text kept. */
export type ReplyAlert = 'balance' | 'plan' | 'sender' | 'limit'

const keys = queryKeys.verifications
const logger = createLogger('CustomerReply')

/** A reply on its way, or one that did not go and can be sent again. */
export type PendingReply = {
  key: string
  body: string
  status: 'sending' | 'failed'
}

// Refusals that leave nothing behind: the text returns to the box.
const REFUSALS: Record<string, ReplyAlert | 'window'> = {
  CUSTOMER_REPLY_BILLING_UNAVAILABLE: 'balance',
  CUSTOMER_REPLY_SENDER_UNAVAILABLE: 'sender',
  CUSTOMER_REPLY_RATE_LIMITED: 'limit',
  CUSTOMER_REPLY_WINDOW_CLOSED: 'window',
}

/**
 * Sends replies from the panel. Each reply keeps one idempotency key, so
 * "Try again" can never send or charge it twice.
 */
export function useCustomerReply(
  verificationId: string,
  cost: ReplyCost | null
) {
  const client = useQueryClient()
  const [text, setText] = useState('')
  const [pending, setPending] = useState<PendingReply[]>([])
  const [alert, setAlert] = useState<ReplyAlert | null>(null)
  const history = keys.messageHistory(verificationId)

  async function post(reply: PendingReply) {
    setAlert(null)
    setPending((list) => [
      ...list.filter((item) => item.key !== reply.key),
      { ...reply, status: 'sending' },
    ])
    try {
      await api.post(
        '/api/verifications/' + verificationId + '/customer-messages/replies',
        { body: reply.body, idempotency_key: reply.key }
      )
      void client.invalidateQueries({ queryKey: keys.messageSummary })
      void client.invalidateQueries({ queryKey: keys.lists() })
      await client.invalidateQueries({ queryKey: history })
      setPending((list) => list.filter((item) => item.key !== reply.key))
    } catch (error) {
      const refusal =
        error instanceof ApiError && error.code
          ? REFUSALS[error.code]
          : undefined
      if (!refusal) {
        logger.warn('Customer reply not sent', {
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
        setPending((list) =>
          list.map((item) =>
            item.key === reply.key ? { ...item, status: 'failed' } : item
          )
        )
        return
      }
      setPending((list) => list.filter((item) => item.key !== reply.key))
      setText((current) => current || reply.body)
      if (refusal === 'window') {
        void client.invalidateQueries({ queryKey: history })
        return
      }
      setAlert(
        refusal === 'balance' && cost?.unit !== 'credit' ? 'plan' : refusal
      )
    }
  }

  return {
    text,
    setText,
    pending,
    alert,
    busy: pending.some((item) => item.status === 'sending'),
    send() {
      const body = text.trim()
      if (!body) return
      setText('')
      void post({ key: crypto.randomUUID(), body, status: 'sending' })
    },
    retry(key: string) {
      const reply = pending.find((item) => item.key === key)
      if (reply) void post(reply)
    },
  }
}
