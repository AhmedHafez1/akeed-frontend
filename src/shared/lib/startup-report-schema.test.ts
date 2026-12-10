import { describe, expect, it } from 'vitest'
import { parseStartupReport } from './startup-report-schema'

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
