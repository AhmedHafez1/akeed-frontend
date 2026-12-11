'use client'

import { resolveEmbeddedContextFromWindow } from '@/shared/lib/embedded-context'
import {
  MAX_RUNTIME_ERRORS,
  safeErrorName,
  type RuntimeErrorSource,
  type RuntimeReportError,
  type RuntimeReportPayload,
  type RuntimeTrigger,
} from '@/shared/lib/startup-report-schema'

/**
 * Watches a Shopify-frame page after the app is ready and reports, without
 * identity or content, when it shows nothing, throws an unhandled error or
 * freezes. Error messages, stacks and page text never leave the browser.
 */

const REPORT_ENDPOINT = '/api/client-startup'
/** Time for the ready page to render its content before it counts as blank. */
export const BLANK_CHECK_DELAY_MS = 4_000
/** A main-thread task this long is a freeze the merchant can notice. */
export const FREEZE_THRESHOLD_MS = 2_000
/** Errors close together are one report. */
const ERROR_REPORT_DELAY_MS = 2_000
export const MAX_RUNTIME_REPORTS = 3
const CONTENT_SELECTOR = '.akeed-embedded-content'

type Describe = () => { path: string; build: string }

interface RuntimeState {
  describe: Describe
  readyAt: number
  errors: RuntimeReportError[]
  errorCount: number
  freezeCount: number
  maxFreezeMs: number
  sent: number
  unsent: boolean
  blankReported: boolean
  timers: number[]
  cleanup: Array<() => void>
}

let state: RuntimeState | null = null

/** True when the app's content area shows no text at all. */
export function isContentBlank(doc: Document = document): boolean {
  const root = doc.querySelector(CONTENT_SELECTOR)
  if (!root) return true
  return (root.textContent ?? '').trim().length === 0
}

function send(trigger: RuntimeTrigger): void {
  const current = state
  if (!current || current.sent >= MAX_RUNTIME_REPORTS) return
  current.sent += 1
  current.unsent = false
  const { path, build } = current.describe()
  const now = performance.now()
  const payload: RuntimeReportPayload = {
    v: 1,
    kind: 'runtime',
    build,
    path,
    trigger,
    atMs: Math.round(now),
    sinceReadyMs: Math.round(now - current.readyAt),
    blank: isContentBlank(),
    visible: document.visibilityState === 'visible',
    errors: [...current.errors],
    errorCount: current.errorCount,
    freezeCount: current.freezeCount,
    maxFreezeMs: Math.round(current.maxFreezeMs),
  }
  try {
    navigator.sendBeacon?.(
      REPORT_ENDPOINT,
      new Blob([JSON.stringify(payload)], { type: 'application/json' })
    )
  } catch {
    /* Reporting never affects the app. */
  }
}

function later(run: () => void, delayMs: number): void {
  const current = state
  if (!current) return
  current.timers.push(window.setTimeout(run, delayMs))
}

function checkBlank(): void {
  const current = state
  if (!current || current.blankReported) return
  // A hidden page renders nothing worth judging; check when it is seen again.
  if (document.visibilityState !== 'visible') return
  if (!isContentBlank()) return
  current.blankReported = true
  send('blank')
}

let errorReportPending = false
function recordError(name: unknown, source: RuntimeErrorSource): void {
  const current = state
  if (!current) return
  current.errorCount += 1
  current.unsent = true
  if (current.errors.length < MAX_RUNTIME_ERRORS) {
    current.errors.push({ name: safeErrorName(name), source })
  }
  if (errorReportPending) return
  errorReportPending = true
  later(() => {
    errorReportPending = false
    send('error')
  }, ERROR_REPORT_DELAY_MS)
}

function recordFreeze(durationMs: number): void {
  const current = state
  if (!current || durationMs < FREEZE_THRESHOLD_MS) return
  current.freezeCount += 1
  current.maxFreezeMs = Math.max(current.maxFreezeMs, durationMs)
  current.unsent = true
  send('freeze')
}

function listen(
  target: EventTarget,
  type: string,
  handler: (event: Event) => void
): void {
  target.addEventListener(type, handler)
  state?.cleanup.push(() => target.removeEventListener(type, handler))
}

/**
 * Starts watching once per document, from the moment the app is ready.
 * Only a Shopify frame is watched.
 */
export function startRuntimeReport(describe: Describe): void {
  if (state || typeof window === 'undefined') return
  if (!resolveEmbeddedContextFromWindow(false).isEmbedded) return
  state = {
    describe,
    readyAt: performance.now(),
    errors: [],
    errorCount: 0,
    freezeCount: 0,
    maxFreezeMs: 0,
    sent: 0,
    unsent: false,
    blankReported: false,
    timers: [],
    cleanup: [],
  }

  listen(window, 'error', (event) => {
    const error = (event as ErrorEvent).error as { name?: unknown } | null
    recordError(error?.name ?? 'Other', 'error')
  })
  listen(window, 'unhandledrejection', (event) => {
    const reason = (event as PromiseRejectionEvent).reason as {
      name?: unknown
    } | null
    recordError(reason?.name ?? 'Other', 'rejection')
  })
  listen(document, 'visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      later(checkBlank, BLANK_CHECK_DELAY_MS)
    } else if (state?.unsent) {
      send('leave')
    }
  })
  listen(window, 'pagehide', () => {
    if (state?.unsent) send('leave')
  })

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) recordFreeze(entry.duration)
      })
      observer.observe({ type: 'longtask', buffered: false })
      state.cleanup.push(() => observer.disconnect())
    } catch {
      /* Long tasks are not reported in every browser. */
    }
  }

  later(checkBlank, BLANK_CHECK_DELAY_MS)
}

/** Test seam: a new document starts a new watch. */
export function resetRuntimeReport(): void {
  if (state) {
    for (const timer of state.timers) window.clearTimeout(timer)
    for (const undo of state.cleanup) undo()
  }
  state = null
  errorReportPending = false
}
