import { describe, expect, it } from 'vitest'
import { parseRuntimeReport, parseStartupReport } from './startup-report-schema'

const valid = {
  v: 1,
  build: 'abc1234',
  path: '/ar/dashboard',
  outcome: 'ready',
  atMs: 2400.4,
  responseMs: 300,
  domInteractiveMs: 900,
  stages: { 'token-exchange': 410, 'auth-gate': 1200 },
  failed: [],
  retries: 0,
  tokenSource: 'url',
}

describe('startup report whitelist', () => {
  it('keeps known fields and rounds durations', () => {
    expect(parseStartupReport(valid)).toEqual({ ...valid, atMs: 2400 })
  })

  it('drops unknown fields, stages and values instead of copying them', () => {
    const report = parseStartupReport({
      ...valid,
      shop: 'synthetic.myshopify.com',
      token: 'synthetic-token',
      stages: { 'token-exchange': 10, 'private-stage': 5, 'auth-gate': -1 },
      failed: ['auth-gate', 'private-stage', 'auth-gate'],
      reason: 'customer said no',
      tokenSource: 'cookie',
    })
    expect(report).toEqual({
      v: 1,
      build: 'abc1234',
      path: '/ar/dashboard',
      outcome: 'ready',
      atMs: 2400,
      responseMs: 300,
      domInteractiveMs: 900,
      stages: { 'token-exchange': 10 },
      failed: ['auth-gate'],
      retries: 0,
    })
  })

  it.each([
    ['not an object', 'ready'],
    ['an array', [valid]],
    ['another version', { ...valid, v: 2 }],
    ['an unknown outcome', { ...valid, outcome: 'maybe' }],
    ['a path with a query', { ...valid, path: '/ar/dashboard?shop=x' }],
    ['a path with an id', { ...valid, path: '/ar/Orders/ID_1' }],
    ['a free-text build', { ...valid, build: 'my laptop' }],
    ['an endless duration', { ...valid, atMs: Infinity }],
    ['a negative retry count', { ...valid, retries: -1 }],
  ])('rejects %s', (_label, input) => {
    expect(parseStartupReport(input)).toBeNull()
  })
})

const runtime = {
  v: 1,
  kind: 'runtime',
  build: 'abc1234',
  path: '/ar/dashboard',
  trigger: 'error',
  atMs: 90_000.4,
  sinceReadyMs: 88_000,
  blank: false,
  visible: true,
  errors: [{ name: 'TypeError', source: 'error' }],
  errorCount: 1,
  freezeCount: 0,
  maxFreezeMs: 0,
}

describe('runtime report whitelist', () => {
  it('keeps known fields and rounds durations', () => {
    expect(parseRuntimeReport(runtime)).toEqual({ ...runtime, atMs: 90_000 })
  })

  it('keeps only error names that look like constructor names', () => {
    const report = parseRuntimeReport({
      ...runtime,
      message: 'synthetic customer',
      errors: [
        { name: 'TypeError: synthetic customer', source: 'error' },
        { name: 'ChunkLoadError', source: 'rejection', stack: 'secret' },
        { name: 'RangeError', source: 'console' },
        ...Array.from({ length: 10 }, () => ({
          name: 'Error',
          source: 'error',
        })),
      ],
    })
    expect(report?.errors.slice(0, 2)).toEqual([
      { name: 'Other', source: 'error' },
      { name: 'ChunkLoadError', source: 'rejection' },
    ])
    expect(report?.errors).toHaveLength(4)
    expect(JSON.stringify(report)).not.toMatch(/synthetic|secret|message/)
  })

  it.each([
    ['a startup report', { ...runtime, kind: undefined }],
    ['an unknown trigger', { ...runtime, trigger: 'click' }],
    ['a missing flag', { ...runtime, blank: 'no' }],
    ['a negative count', { ...runtime, errorCount: -1 }],
    ['a path with a query', { ...runtime, path: '/ar/dashboard?shop=x' }],
  ])('rejects %s', (_label, input) => {
    expect(parseRuntimeReport(input)).toBeNull()
  })
})
