import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BLANK_CHECK_DELAY_MS,
  isContentBlank,
  resetRuntimeReport,
  startRuntimeReport,
} from './runtime-report'

const describePage = () => ({ path: '/ar/dashboard', build: 'local' })
let beacon: ReturnType<typeof vi.fn>
let longTasks:
  | ((list: { getEntries: () => { duration: number }[] }) => void)
  | null

async function reports() {
  return Promise.all(
    beacon.mock.calls.map(
      async ([, body]) =>
        JSON.parse(await (body as Blob).text()) as Record<string, unknown>
    )
  )
}
function renderContent(text: string) {
  document.body.innerHTML = `<div class="akeed-embedded-content">${text}</div>`
}
function raise(type: 'error' | 'unhandledrejection', value: unknown) {
  const event = new Event(type)
  Object.assign(event, type === 'error' ? { error: value } : { reason: value })
  window.dispatchEvent(event)
}

describe('runtime report after the app is ready', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetRuntimeReport()
    window.history.replaceState(
      null,
      '',
      '/ar/dashboard?shop=synthetic.myshopify.com&host=host-a'
    )
    beacon = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: beacon,
    })
    longTasks = null
    vi.stubGlobal(
      'PerformanceObserver',
      class {
        constructor(
          callback: (list: { getEntries: () => { duration: number }[] }) => void
        ) {
          longTasks = callback
        }
        observe() {}
        disconnect() {}
      }
    )
    renderContent('Confirmations')
  })
  afterEach(() => {
    resetRuntimeReport()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('stays silent while the page shows content and nothing goes wrong', async () => {
    startRuntimeReport(describePage)
    await vi.advanceTimersByTimeAsync(BLANK_CHECK_DELAY_MS + 1)
    expect(beacon).not.toHaveBeenCalled()
  })

  it('reports a ready page whose content area is empty', async () => {
    renderContent('   ')
    startRuntimeReport(describePage)
    await vi.advanceTimersByTimeAsync(BLANK_CHECK_DELAY_MS + 1)
    const [report] = await reports()
    expect(report).toMatchObject({
      kind: 'runtime',
      trigger: 'blank',
      blank: true,
      path: '/ar/dashboard',
    })
  })

  it('checks a hidden page only when it is seen again', async () => {
    renderContent('')
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden')
    startRuntimeReport(describePage)
    await vi.advanceTimersByTimeAsync(BLANK_CHECK_DELAY_MS + 1)
    expect(beacon).not.toHaveBeenCalled()
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(BLANK_CHECK_DELAY_MS + 1)
    expect((await reports())[0]).toMatchObject({ trigger: 'blank' })
  })

  it('reports error names together, never their messages', async () => {
    startRuntimeReport(describePage)
    raise('error', new TypeError('synthetic customer name'))
    raise('unhandledrejection', { name: 'ChunkLoadError', message: 'secret' })
    raise('error', { name: 'synthetic customer name' })
    await vi.advanceTimersByTimeAsync(2_001)
    const all = await reports()
    expect(all).toHaveLength(1)
    expect(all[0]).toMatchObject({
      trigger: 'error',
      errorCount: 3,
      errors: [
        { name: 'TypeError', source: 'error' },
        { name: 'ChunkLoadError', source: 'rejection' },
        { name: 'Other', source: 'error' },
      ],
    })
    expect(JSON.stringify(all)).not.toMatch(/synthetic|secret|host-a/)
  })

  it('reports main-thread freezes over the threshold only', async () => {
    startRuntimeReport(describePage)
    longTasks!({ getEntries: () => [{ duration: 400 }] })
    expect(beacon).not.toHaveBeenCalled()
    longTasks!({ getEntries: () => [{ duration: 3_200 }] })
    expect((await reports())[0]).toMatchObject({
      trigger: 'freeze',
      freezeCount: 1,
      maxFreezeMs: 3_200,
    })
  })

  it('sends at most three reports per page', async () => {
    startRuntimeReport(describePage)
    for (let i = 0; i < 6; i += 1) {
      longTasks!({ getEntries: () => [{ duration: 2_500 }] })
    }
    expect(beacon).toHaveBeenCalledTimes(3)
  })

  it('watches only a Shopify frame, once per page', async () => {
    window.history.replaceState(null, '', '/ar/login')
    renderContent('')
    startRuntimeReport(describePage)
    await vi.advanceTimersByTimeAsync(BLANK_CHECK_DELAY_MS + 1)
    expect(beacon).not.toHaveBeenCalled()
  })

  it('treats a missing content area as blank', () => {
    document.body.innerHTML = '<main>Something went wrong</main>'
    expect(isContentBlank()).toBe(true)
  })
})
