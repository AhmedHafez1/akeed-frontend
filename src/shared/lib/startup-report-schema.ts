/**
 * The shape of the anonymous startup report, shared by the browser that sends
 * it and the route that logs it. Only these fields and values are accepted.
 */

export const STARTUP_REPORT_STAGES = [
  'app-bridge',
  'session-token',
  'token-exchange',
  'install-check',
  'onboarding-request',
  'auth-gate',
] as const
export type StartupReportStage = (typeof STARTUP_REPORT_STAGES)[number]

export const STARTUP_OUTCOMES = ['ready', 'failed', 'left'] as const
export type StartupOutcome = (typeof STARTUP_OUTCOMES)[number]

export const STARTUP_FAILURE_REASONS = [
  'timeout',
  'network',
  'http',
  'server',
  'unknown',
] as const
export type StartupFailureReason = (typeof STARTUP_FAILURE_REASONS)[number]

export const STARTUP_TOKEN_SOURCES = ['url', 'app-bridge'] as const
export type StartupTokenSource = (typeof STARTUP_TOKEN_SOURCES)[number]

/** Route names only; `sanitizedStartupPath` already drops ids and queries. */
const PATH_PATTERN = /^\/[a-z0-9/-]{0,63}$/
const BUILD_PATTERN = /^(?:local|[0-9a-f]{7,40})$/i
/** Anything longer is not a startup and is dropped as noise. */
const MAX_DURATION_MS = 10 * 60_000
const MAX_RETRIES = 10

export interface StartupReportPayload {
  v: 1
  build: string
  path: string
  outcome: StartupOutcome
  reason?: StartupFailureReason
  atMs: number
  responseMs?: number
  domInteractiveMs?: number
  stages: Partial<Record<StartupReportStage, number>>
  failed: StartupReportStage[]
  retries: number
  tokenSource?: StartupTokenSource
}

function oneOf<T extends string>(
  values: readonly T[],
  value: unknown
): T | undefined {
  return typeof value === 'string' &&
    (values as readonly string[]).includes(value)
    ? (value as T)
    : undefined
}

function duration(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_DURATION_MS
    ? Math.round(value)
    : undefined
}

/**
 * Rebuilds a report from whitelisted fields only, or returns null. Unknown
 * fields are dropped, never copied, so nothing else can reach the log.
 */
export function parseStartupReport(
  input: unknown
): StartupReportPayload | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>
  if (raw.v !== 1) return null

  const outcome = oneOf(STARTUP_OUTCOMES, raw.outcome)
  const atMs = duration(raw.atMs)
  const build =
    typeof raw.build === 'string' && BUILD_PATTERN.test(raw.build)
      ? raw.build
      : undefined
  const path =
    typeof raw.path === 'string' && PATH_PATTERN.test(raw.path)
      ? raw.path
      : undefined
  const retries =
    typeof raw.retries === 'number' &&
    Number.isInteger(raw.retries) &&
    raw.retries >= 0 &&
    raw.retries <= MAX_RETRIES
      ? raw.retries
      : undefined
  if (!outcome || atMs === undefined || !build || !path) return null
  if (retries === undefined) return null

  const stages: Partial<Record<StartupReportStage, number>> = {}
  if (raw.stages && typeof raw.stages === 'object') {
    const source = raw.stages as Record<string, unknown>
    for (const stage of STARTUP_REPORT_STAGES) {
      const value = duration(source[stage])
      if (value !== undefined) stages[stage] = value
    }
  }
  const failed = Array.isArray(raw.failed)
    ? [
        ...new Set(
          raw.failed
            .map((stage) => oneOf(STARTUP_REPORT_STAGES, stage))
            .filter((stage): stage is StartupReportStage => Boolean(stage))
        ),
      ]
    : []

  const reason = oneOf(STARTUP_FAILURE_REASONS, raw.reason)
  const tokenSource = oneOf(STARTUP_TOKEN_SOURCES, raw.tokenSource)
  const responseMs = duration(raw.responseMs)
  const domInteractiveMs = duration(raw.domInteractiveMs)

  return {
    v: 1,
    build,
    path,
    outcome,
    ...(reason ? { reason } : {}),
    atMs,
    ...(responseMs !== undefined ? { responseMs } : {}),
    ...(domInteractiveMs !== undefined ? { domInteractiveMs } : {}),
    stages,
    failed,
    retries,
    ...(tokenSource ? { tokenSource } : {}),
  }
}
