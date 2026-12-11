import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

const report = {
  v: 1,
  build: 'local',
  path: '/en/dashboard',
  outcome: 'failed',
  reason: 'timeout',
  atMs: 9000,
  stages: { 'session-token': 8000 },
  failed: ['session-token'],
  retries: 2,
}

function post(body: string) {
  return POST(
    new Request('http://localhost/api/client-startup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    })
  )
}

describe('client startup report route', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })
  afterEach(() => vi.restoreAllMocks())

  it('logs one line with the whitelisted fields only', async () => {
    const response = await post(
      JSON.stringify({ ...report, shop: 'synthetic.myshopify.com' })
    )
    expect(response.status).toBe(204)
    expect(console.log).toHaveBeenCalledTimes(1)
    const line = JSON.parse(String(vi.mocked(console.log).mock.calls[0][0]))
    expect(line).toEqual({ event: 'embedded-startup', ...report })
  })

  it('logs a runtime report as its own event', async () => {
    const runtime = {
      v: 1,
      kind: 'runtime',
      build: 'local',
      path: '/ar/dashboard',
      trigger: 'blank',
      atMs: 6000,
      sinceReadyMs: 4000,
      blank: true,
      visible: true,
      errors: [],
      errorCount: 0,
      freezeCount: 0,
      maxFreezeMs: 0,
    }
    const response = await post(JSON.stringify({ ...runtime, text: 'secret' }))
    expect(response.status).toBe(204)
    const line = JSON.parse(String(vi.mocked(console.log).mock.calls[0][0]))
    const { kind, ...fields } = runtime
    expect(line).toEqual({ event: 'embedded-runtime', ...fields })
    expect(line).not.toHaveProperty('kind', kind)
  })

  it('refuses a malformed runtime report without logging', async () => {
    const response = await post(JSON.stringify({ v: 1, kind: 'runtime' }))
    expect(response.status).toBe(400)
    expect(console.log).not.toHaveBeenCalled()
  })

  it('refuses a body over the size cap without logging', async () => {
    const response = await post(
      JSON.stringify({ ...report, padding: 'x'.repeat(4_000) })
    )
    expect(response.status).toBe(413)
    expect(console.log).not.toHaveBeenCalled()
  })

  it('stops reading a body without a declared length once it passes the cap', async () => {
    const pull = vi.fn()
    let sent = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pull()
        sent += 1
        if (sent > 100) controller.close()
        else controller.enqueue(new Uint8Array(1_000))
      },
    })
    const response = await POST(
      new Request('http://localhost/api/client-startup', {
        method: 'POST',
        body,
        duplex: 'half',
      } as RequestInit)
    )
    expect(response.status).toBe(413)
    expect(pull.mock.calls.length).toBeLessThan(10)
    expect(console.log).not.toHaveBeenCalled()
  })

  it.each(['not json', '{"v":1}', '[]'])(
    'refuses malformed input %s without logging',
    async (body) => {
      expect((await post(body)).status).toBe(400)
      expect(console.log).not.toHaveBeenCalled()
    }
  )
})
