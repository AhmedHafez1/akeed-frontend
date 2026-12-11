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

/**
 * What went wrong after the app was ready: a page with no content, an
 * unhandled error, or a frozen main thread. Sent from the same frame, with the
 * same anonymity as the startup report.
 */
export const RUNTIME_TRIGGERS = ['blank', 'error', 'freeze', 'leave'] as const
export type RuntimeTrigger = (typeof RUNTIME_TRIGGERS)[number]

export const RUNTIME_ERROR_SOURCES = ['error', 'rejection'] as const
export type RuntimeErrorSource = (typeof RUNTIME_ERROR_SOURCES)[number]

/** Constructor names only (`TypeError`, `ChunkLoadError`); never a message. */
const ERROR_NAME_PATTERN = /^[A-Z][A-Za-z]{0,39}$/
export const MAX_RUNTIME_ERRORS = 5
/** A tab can stay open all day; later reports are still useful. */
const MAX_RUNTIME_MS = 24 * 60 * 60_000
const MAX_COUNT = 10_000

export interface RuntimeReportError {
  name: string
  source: RuntimeErrorSource
}

export interface RuntimeReportPayload {
  v: 1
  kind: 'runtime'
  build: string
  path: string
  trigger: RuntimeTrigger
  atMs: number
  sinceReadyMs: number
  blank: boolean
  visible: boolean
  errors: RuntimeReportError[]
  errorCount: number
  freezeCount: number
  maxFreezeMs: number
}

/** Keeps an error's constructor name when it looks like one, else `Other`. */
export function safeErrorName(name: unknown): string {
  return typeof name === 'string' && ERROR_NAME_PATTERN.test(name)
    ? name
    : 'Other'
}

function runtimeDuration(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_RUNTIME_MS
    ? Math.round(value)
    : undefined
}

function count(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_COUNT
    ? value
    : undefined
}

/** Rebuilds a runtime report from whitelisted fields only, or returns null. */
export function parseRuntimeReport(
  input: unknown
): RuntimeReportPayload | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>
  if (raw.v !== 1 || raw.kind !== 'runtime') return null

  const trigger = oneOf(RUNTIME_TRIGGERS, raw.trigger)
  const build =
    typeof raw.build === 'string' && BUILD_PATTERN.test(raw.build)
      ? raw.build
      : undefined
  const path =
    typeof raw.path === 'string' && PATH_PATTERN.test(raw.path)
      ? raw.path
      : undefined
  const atMs = runtimeDuration(raw.atMs)
  const sinceReadyMs = runtimeDuration(raw.sinceReadyMs)
  const errorCount = count(raw.errorCount)
  const freezeCount = count(raw.freezeCount)
  const maxFreezeMs = runtimeDuration(raw.maxFreezeMs)
  if (!trigger || !build || !path) return null
  if (atMs === undefined || sinceReadyMs === undefined) return null
  if (errorCount === undefined || freezeCount === undefined) return null
  if (maxFreezeMs === undefined) return null
  if (typeof raw.blank !== 'boolean' || typeof raw.visible !== 'boolean')
    return null

  const errors: RuntimeReportError[] = Array.isArray(raw.errors)
    ? raw.errors
        .slice(0, MAX_RUNTIME_ERRORS)
        .map((entry) => {
          const item = (entry ?? {}) as Record<string, unknown>
          const source = oneOf(RUNTIME_ERROR_SOURCES, item.source)
          return source ? { name: safeErrorName(item.name), source } : null
        })
        .filter((entry): entry is RuntimeReportError => entry !== null)
    : []

  return {
    v: 1,
    kind: 'runtime',
    build,
    path,
    trigger,
    atMs,
    sinceReadyMs,
    blank: raw.blank,
    visible: raw.visible,
    errors,
    errorCount,
    freezeCount,
    maxFreezeMs,
  }
}
