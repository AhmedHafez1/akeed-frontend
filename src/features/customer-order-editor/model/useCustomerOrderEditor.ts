'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/shared/lib/http'
import {
  customerOrderEditorApi,
  type CustomerEditableOrder,
  type OrderEditCatalogItem,
  type OrderEditCatalogPage,
  type OrderEditResult,
  type OrderEditReview,
  type OrderEditSubmission,
  type ProductOrderEditDraft,
  type ProductOrderEditSubmission,
} from '../api/customerOrderEditorApi'

type PageState =
  | 'loading'
  | 'ready'
  | 'expired'
  | 'unavailable'
  | 'confirmed'
  | 'canceled'
type Issue =
  | 'connection'
  | 'stockChanged'
  | 'orderChanged'
  | 'changesRejected'
  | 'shippingUnverified'
  | 'totalChanged'
  | 'reviewRequired'
  | 'productEditsUnavailable'
type Operation =
  | 'idle'
  | 'reviewing'
  | 'submitting'
  | 'canceling'
  | 'retrySave'
  | 'retryCancel'

type DraftAddition = OrderEditCatalogItem & { quantity: number }
type Submission = OrderEditSubmission | ProductOrderEditSubmission
const emptyCatalog: OrderEditCatalogPage = { items: [], nextCursor: null }

function issueFor(code?: string): Issue {
  switch (code) {
    case 'CUSTOMER_ORDER_EDIT_STALE':
      return 'orderChanged'
    case 'CUSTOMER_ORDER_EDIT_VARIANT_UNAVAILABLE':
      return 'stockChanged'
    case 'CUSTOMER_ORDER_EDIT_REJECTED':
      return 'changesRejected'
    case 'CUSTOMER_ORDER_EDIT_SHIPPING_UNVERIFIED':
      return 'shippingUnverified'
    case 'CUSTOMER_ORDER_EDIT_REVIEW_REQUIRED':
      return 'reviewRequired'
    case 'CUSTOMER_ORDER_EDIT_TOTAL_CHANGED':
      return 'totalChanged'
    case 'CUSTOMER_ORDER_EDIT_PRODUCT_EDITS_UNAVAILABLE':
      return 'productEditsUnavailable'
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
  const retrySubmission = useRef<Submission | null>(null)
  const catalogRequest = useRef<AbortController | null>(null)
  const [state, setState] = useState<PageState>('loading')
  const [order, setOrder] = useState<CustomerEditableOrder | null>(null)
  const [variants, setVariants] = useState<Record<string, string>>({})
  const [removals, setRemovals] = useState<string[]>([])
  const [additions, setAdditions] = useState<DraftAddition[]>([])
  const [review, setReview] = useState<OrderEditReview | null>(null)
  const [catalog, setCatalog] = useState(emptyCatalog)
  const [catalogState, setCatalogState] = useState<
    'idle' | 'loading' | 'error'
  >('idle')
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
      setRemovals([])
      setAdditions([])
      setReview(null)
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
      catalogRequest.current?.abort()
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
      if (result.state === 'failed') {
        setReview(result.review ?? null)
        setIssue(issueFor(result.code))
      } else setState(result.state)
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

  const buildDraft = (
    currentOrder: CustomerEditableOrder
  ): ProductOrderEditDraft => ({
    revision: currentOrder.revision,
    variants: Object.entries(variants)
      .filter(([lineId, variantId]) => variantId && !removals.includes(lineId))
      .map(([lineId, variantId]) => ({ lineId, variantId })),
    removals,
    additions: additions.map(({ variantId, quantity }) => ({
      variantId,
      quantity,
    })),
  })
  const remainingLines =
    order?.lines.filter((line) => !removals.includes(line.id)) ?? []
  const emptyDraft = Boolean(
    order && remainingLines.length === 0 && additions.length === 0
  )

  const reviewDraft = async () => {
    if (
      !order?.productEdits ||
      !accessToken.current ||
      emptyDraft ||
      activeRequest.current ||
      pendingId ||
      retrySubmission.current
    )
      return
    activeRequest.current = true
    setIssue(null)
    setOperation('reviewing')
    try {
      setReview(
        await customerOrderEditorApi.review(
          accessToken.current,
          buildDraft(order)
        )
      )
    } catch (error) {
      const terminal = terminalState(error)
      if (terminal) setState(terminal)
      else
        setIssue(issueFor(error instanceof ApiError ? error.code : undefined))
    } finally {
      setOperation('idle')
      activeRequest.current = false
    }
  }

  const searchCatalog = async (search: string, after?: string) => {
    if (!accessToken.current || !order?.productEdits) return
    catalogRequest.current?.abort()
    const request = new AbortController()
    catalogRequest.current = request
    setCatalogState('loading')
    if (!after) setCatalog(emptyCatalog)
    try {
      const page = await customerOrderEditorApi.catalog(
        accessToken.current,
        search,
        after,
        request.signal
      )
      if (request.signal.aborted) return
      setCatalog((previous) => ({
        items: after
          ? [
              ...previous.items,
              ...page.items.filter(
                (item) =>
                  !previous.items.some(
                    ({ variantId }) => variantId === item.variantId
                  )
              ),
            ]
          : page.items,
        nextCursor: page.nextCursor,
      }))
      setCatalogState('idle')
    } catch (error) {
      if (request.signal.aborted) return
      if (terminalState(error) === 'expired') setState('expired')
      setCatalogState('error')
    }
  }

  const addProduct = (item: OrderEditCatalogItem) => {
    setAdditions((previous) => {
      const existing = previous.find(
        ({ variantId }) => variantId === item.variantId
      )
      if (!existing) return [...previous, { ...item, quantity: 1 }]
      return previous.map((entry) =>
        entry === existing
          ? { ...entry, quantity: Math.min(99, entry.quantity + 1) }
          : entry
      )
    })
    setIssue(null)
  }

  const submit = async () => {
    if (!order || !accessToken.current || activeRequest.current || pendingId)
      return
    if (
      !retrySubmission.current &&
      order.productEdits &&
      (!review || emptyDraft)
    )
      return
    const draft = buildDraft(order)
    const submission: Submission = retrySubmission.current ?? {
      submissionId: crypto.randomUUID(),
      ...(review
        ? { ...draft, reviewToken: review.reviewToken }
        : {
            revision: draft.revision,
            variants: draft.variants,
          }),
    }
    activeRequest.current = true
    setOperation('submitting')
    setIssue(null)
    try {
      const result =
        'reviewToken' in submission
          ? await customerOrderEditorApi.confirm(
              accessToken.current,
              submission
            )
          : await customerOrderEditorApi.submit(accessToken.current, submission)
      retrySubmission.current = null
      setOperation('idle')
      receiveResult(result, submission.submissionId)
    } catch (error) {
      const terminal = terminalState(error)
      if (terminal) setState(terminal)
      else if (
        error instanceof ApiError &&
        error.code?.startsWith('CUSTOMER_ORDER_EDIT_')
      ) {
        setReview(null)
        setIssue(issueFor(error.code))
      } else {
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
    remainingLines,
    removals,
    additions,
    emptyDraft,
    review,
    catalog,
    catalogState,
    issue,
    operation,
    pending: pendingId !== null,
    selectVariant: (lineId: string, variantId: string) => {
      setVariants((previous) => ({ ...previous, [lineId]: variantId }))
      setIssue(null)
    },
    removeLine: (lineId: string) => {
      setRemovals((previous) => [...previous, lineId])
      setIssue(null)
    },
    undoRemoval: (lineId: string) => {
      setRemovals((previous) => previous.filter((id) => id !== lineId))
      setIssue(null)
    },
    addProduct,
    removeAddition: (variantId: string) => {
      setAdditions((previous) =>
        previous.filter((item) => item.variantId !== variantId)
      )
      setIssue(null)
    },
    keepEditing: () => {
      setReview(null)
      setIssue(null)
    },
    searchCatalog,
    reviewDraft,
    reload,
    submit,
    cancel,
  }
}
