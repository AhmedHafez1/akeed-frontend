'use client'

import { resolveEmbeddedContextFromWindow } from '@/shared/lib/embedded-context'
import {
  STARTUP_REPORT_STAGES,
  type StartupFailureReason,
  type StartupOutcome,
  type StartupReportPayload,
  type StartupReportStage,
  type StartupTokenSource,
} from '@/shared/lib/startup-report-schema'

/**
 * One anonymous report per cold open of the Shopify app: how long the open
 * took and whether it finished. It carries no identity, token, address or
 * content; the receiving route only logs the whitelisted fields.
 */

export const STARTUP_REPORT_ENDPOINT = '/api/client-startup'

const stages: Partial<Record<StartupReportStage, number>> = {}
const failed = new Set<StartupReportStage>()
let retries = 0
let tokenSource: StartupTokenSource | undefined
let sent = false
let listening = false
let describe: () => { path: string; build: string } = () => ({
  path: '/',
  build: 'local',
})

function isReportStage(stage: string): stage is StartupReportStage {
  return (STARTUP_REPORT_STAGES as readonly string[]).includes(stage)
}

const round = (value: number) => Math.round(value)

function listenForLeave(): void {
  if (listening || typeof window === 'undefined') return
  listening = true
  // Leaving before the app is ready is the case a report must not miss.
  window.addEventListener('pagehide', () => sendStartupReport('left'))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sendStartupReport('left')
  })
}

/** Supplies the sanitized route and build label from the diagnostics module. */
export function configureStartupReport(
  describer: () => { path: string; build: string }
): void {
  describe = describer
}

export function recordStartupReportStage(
  stage: string,
  durationMs: number,
  success: boolean
): void {
  if (sent || !isReportStage(stage)) return
  if (!Number.isFinite(durationMs) || durationMs < 0) return
  stages[stage] = round(durationMs)
  if (!success) failed.add(stage)
  listenForLeave()
}

export function recordStartupTokenSource(source: StartupTokenSource): void {
  if (!sent) tokenSource = source
}

export function recordStartupRetry(): void {
  if (!sent) retries += 1
}

/** Maps a startup error to a coarse reason without reading its message. */
export function startupFailureReason(error: unknown): StartupFailureReason {
  if (error instanceof DOMException && error.name === 'TimeoutError')
    return 'timeout'
  if (error instanceof TypeError) return 'network'
  const status = (error as { status?: unknown } | null)?.status
  if (typeof status === 'number') return status >= 500 ? 'server' : 'http'
  return 'unknown'
}

function navigationTiming(): Pick<
  StartupReportPayload,
  'responseMs' | 'domInteractiveMs'
> {
  const nav = performance.getEntriesByType?.('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined
  if (!nav) return {}
  return {
    responseMs: round(nav.responseStart),
    domInteractiveMs: round(nav.domInteractive),
  }
}

export function buildStartupReport(
  outcome: StartupOutcome,
  reason?: StartupFailureReason
): StartupReportPayload {
  const { path, build } = describe()
  return {
    v: 1,
    build,
    path,
    outcome,
    ...(reason ? { reason } : {}),
    atMs: round(performance.now()),
    ...navigationTiming(),
    stages: { ...stages },
    failed: [...failed],
    retries,
    ...(tokenSource ? { tokenSource } : {}),
  }
}

/** Sends the report once per document, and only from a Shopify frame. */
export function sendStartupReport(
  outcome: StartupOutcome,
  reason?: StartupFailureReason
): void {
  if (sent || typeof window === 'undefined') return
  if (!resolveEmbeddedContextFromWindow(false).isEmbedded) return
  sent = true
  try {
    const body = new Blob(
      [JSON.stringify(buildStartupReport(outcome, reason))],
      { type: 'application/json' }
    )
    navigator.sendBeacon?.(STARTUP_REPORT_ENDPOINT, body)
  } catch {
    /* Reporting never affects the app. */
  }
}

/** Test seam: a new document starts a new report. */
export function resetStartupReport(): void {
  for (const stage of STARTUP_REPORT_STAGES) delete stages[stage]
  failed.clear()
  retries = 0
  tokenSource = undefined
  sent = false
}
