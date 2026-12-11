'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/shared/lib/http'
import {
  customerOrderEditorApi,
  type CustomerEditableOrder,
  type OrderEditResult,
  type OrderEditSubmission,
} from '../api/customerOrderEditorApi'

type PageState =
  | 'loading'
  | 'ready'
  | 'expired'
  | 'unavailable'
  | 'confirmed'
  | 'canceled'
type Issue = 'connection' | 'stockChanged' | 'orderChanged' | 'changesRejected'
type Operation =
  | 'idle'
  | 'submitting'
  | 'canceling'
  | 'retrySave'
  | 'retryCancel'

function issueFor(code?: string): Issue {
  switch (code) {
    case 'CUSTOMER_ORDER_EDIT_STALE':
      return 'orderChanged'
    case 'CUSTOMER_ORDER_EDIT_VARIANT_UNAVAILABLE':
      return 'stockChanged'
    case 'CUSTOMER_ORDER_EDIT_REJECTED':
      return 'changesRejected'
    default:
      return 'connection'
  }
}

function terminalState(error: unknown) {
  if (!(error instanceof ApiError)) return null
  if (error.status === 410) return 'expired'
  if (
    error.code === 'CUSTOMER_ORDER_EDIT_CLOSED' ||
    error.code === 'CUSTOMER_ORDER_EDIT_INELIGIBLE'
  )
    return 'unavailable'
  return null
}

export function useCustomerOrderEditor() {
  const accessToken = useRef<string | null>(null)
  const activeRequest = useRef(false)
  const retrySubmission = useRef<OrderEditSubmission | null>(null)
  const [state, setState] = useState<PageState>('loading')
  const [order, setOrder] = useState<CustomerEditableOrder | null>(null)
  const [variants, setVariants] = useState<Record<string, string>>({})
  const [issue, setIssue] = useState<Issue | null>(null)
  const [operation, setOperation] = useState<Operation>('idle')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      if (!accessToken.current) {
        await Promise.resolve()
        if (!signal?.aborted) setState('expired')
        return
      }
      const latest = await customerOrderEditorApi.load(
        accessToken.current,
        signal
      )
      if (signal?.aborted) return
      setOrder(latest)
      setVariants({})
      setIssue(null)
      setState('ready')
    } catch (error) {
      if (signal?.aborted) return
      const terminal = terminalState(error)
      if (terminal) {
        setState(terminal)
      } else {
        setIssue('connection')
        setState('ready')
      }
    }
  }, [])

  useEffect(() => {
    if (accessToken.current === null) {
      accessToken.current = window.location.hash.slice(1)
      if (window.location.hash)
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search
        )
    }
    const controller = new AbortController()
    // A reminder can open a fresh link in the same browser tab.
    const reopen = () => {
      if (window.location.hash) window.location.reload()
    }
    window.addEventListener('hashchange', reopen)
    void load(controller.signal)
    return () => {
      controller.abort()
      window.removeEventListener('hashchange', reopen)
    }
  }, [load])

  const receiveResult = useCallback(
    (result: OrderEditResult, submissionId: string) => {
      if (result.state === 'pending') {
        setPendingId(submissionId)
        return
      }
      setPendingId(null)
      if (result.state === 'failed') setIssue(issueFor(result.code))
      else setState(result.state)
    },
    []
  )

  useEffect(() => {
    if (!pendingId || !accessToken.current) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    const token = accessToken.current
    const check = async () => {
      try {
        const result = await customerOrderEditorApi.status(
          token,
          pendingId,
          controller.signal
        )
        if (controller.signal.aborted) return
        if (result.state !== 'pending') {
          receiveResult(result, pendingId)
          return
        }
      } catch (error) {
        if (controller.signal.aborted) return
        const terminal = terminalState(error)
        if (terminal) {
          setPendingId(null)
          setState(terminal)
          return
        }
      }
      timer = setTimeout(() => void check(), 2500)
    }
    timer = setTimeout(() => void check(), 2500)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [pendingId, receiveResult])

  const reload = async () => {
    if (activeRequest.current) return
    activeRequest.current = true
    setState('loading')
    setIssue(null)
    await load()
    activeRequest.current = false
  }

  const submit = async () => {
    if (!order || !accessToken.current || activeRequest.current || pendingId)
      return
    const submission = retrySubmission.current ?? {
      submissionId: crypto.randomUUID(),
      revision: order.revision,
      variants: Object.entries(variants)
        .filter(([, variantId]) => variantId)
        .map(([lineId, variantId]) => ({ lineId, variantId })),
    }
    activeRequest.current = true
    setOperation('submitting')
    setIssue(null)
    try {
      const result = await customerOrderEditorApi.submit(
        accessToken.current,
        submission
      )
      retrySubmission.current = null
      setOperation('idle')
      receiveResult(result, submission.submissionId)
    } catch (error) {
      const terminal = terminalState(error)
      if (terminal) setState(terminal)
      else if (
        error instanceof ApiError &&
        error.code?.startsWith('CUSTOMER_ORDER_EDIT_')
      )
        setIssue(issueFor(error.code))
      else {
        retrySubmission.current = submission
        setOperation('retrySave')
        setIssue('connection')
        return
      }
      retrySubmission.current = null
      setOperation('idle')
    } finally {
      activeRequest.current = false
    }
  }

  const cancel = async () => {
    if (
      !accessToken.current ||
      activeRequest.current ||
      pendingId ||
      retrySubmission.current
    )
      return
    activeRequest.current = true
    setOperation('canceling')
    setIssue(null)
    try {
      await customerOrderEditorApi.cancel(accessToken.current)
      setOperation('idle')
      setState('canceled')
    } catch (error) {
      const terminal = terminalState(error)
      if (terminal) {
        setOperation('idle')
        setState(terminal)
      } else {
        setOperation('retryCancel')
        setIssue('connection')
      }
    } finally {
      activeRequest.current = false
    }
  }

  return {
    state,
    order,
    variants,
    issue,
    operation,
    pending: pendingId !== null,
    selectVariant: (lineId: string, variantId: string) =>
      setVariants((previous) => ({ ...previous, [lineId]: variantId })),
    reload,
    submit,
    cancel,
  }
}
