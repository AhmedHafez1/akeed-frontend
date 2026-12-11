import { Component, StrictMode, type ReactNode } from 'react'
import { resetStartupReport } from '@/shared/lib/startup-report'
import { resetRuntimeReport } from '@/shared/lib/runtime-report'
import { act, render, screen, waitFor } from '@testing-library/react'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmbeddedAuthGate } from './EmbeddedAuthGate'
import { clearEmbeddedAuthCaches } from '@/features/onboarding/lib/embeddedAuth'
import { fetchOnboardingState } from '@/features/onboarding/api/onboardingApi'
import { activationStateOptions } from '@/features/dashboard/api/activationQueries'
import { api } from '@/shared/lib/auth'
import { queryKeys } from '@/shared/query/keys'
import {
  confirmationsListOptions,
  verificationOverviewOptions,
} from '@/features/dashboard/api/verificationQueries'

const router = { replace: vi.fn() }
const bridge = {
  idToken: vi.fn().mockResolvedValue('synthetic-token'),
  loading: vi.fn(),
}
vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => router,
}))
vi.mock('@/shared/hooks/useAkeedMode', () => ({
  useAkeedMode: () => ({
    isEmbedded: true,
    isLoading: false,
    shopDomain: new URLSearchParams(window.location.search).get('shop'),
    hostParam: new URLSearchParams(window.location.search).get('host'),
    shopify: bridge,
  }),
}))
vi.mock(
  '@/features/onboarding',
  () => import('@/features/onboarding/lib/embeddedAuth')
)
vi.mock('@/features/onboarding/api/onboardingApi', () => ({
  fetchOnboardingState: vi.fn(),
  OnboardingApiError: class extends Error {},
}))
vi.mock('@/shared/lib/auth', () => ({
  primeShopifySessionToken: vi.fn(),
  api: { get: vi.fn() },
}))
const response = {
  state: {
    onboardingStatus: 'completed',
    permissions: { canUpdateConfiguration: false },
  },
}
function Activation() {
  const query = useQuery(activationStateOptions())
  return (
    <div>
      {query.data
        ? `ready:${String(query.data.permissions?.canUpdateConfiguration)}`
        : 'waiting'}
    </div>
  )
}
function tree(
  client: QueryClient,
  gate: 'dashboard' | 'landing' = 'dashboard'
) {
  return (
    <QueryClientProvider client={client}>
      <StrictMode>
        <EmbeddedAuthGate onboardingGate={gate}>
          <Activation />
        </EmbeddedAuthGate>
      </StrictMode>
    </QueryClientProvider>
  )
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <div>error-page</div> : this.props.children
  }
}
function gatedWithFallback(client: QueryClient) {
  return (
    <QueryClientProvider client={client}>
      <Boundary>
        <EmbeddedAuthGate
          onboardingGate="dashboard"
          fallback={<div>skeleton</div>}
        >
          <Activation />
        </EmbeddedAuthGate>
      </Boundary>
    </QueryClientProvider>
  )
}
describe('embedded gate startup', () => {
  let beacon: ReturnType<typeof vi.fn>
  beforeEach(() => {
    vi.clearAllMocks()
    resetStartupReport()
    resetRuntimeReport()
    bridge.idToken.mockResolvedValue('synthetic-token')
    vi.stubGlobal('shopify', bridge)
    beacon = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: beacon,
    })
    window.history.replaceState(
      null,
      '',
      '/ar/dashboard?shop=synthetic.myshopify.com&host=host-a'
    )
    clearEmbeddedAuthCaches()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify({ installed: true }))
    )
    vi.mocked(api.get).mockResolvedValue(response)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('shows the page skeleton on the first render of a cold open and reports once', async () => {
    vi.mocked(fetchOnboardingState).mockResolvedValue(response as never)
    const client = new QueryClient()
    render(gatedWithFallback(client))
    expect(screen.getByText('skeleton')).toBeTruthy()
    await screen.findByText('ready:false')
    expect(beacon).toHaveBeenCalledTimes(1)
    const [url, body] = beacon.mock.calls[0] as [string, Blob]
    expect(url).toBe('/api/client-startup')
    const report = JSON.parse(await body.text()) as Record<string, unknown>
    expect(report).toMatchObject({ outcome: 'ready', path: '/ar/dashboard' })
    expect(JSON.stringify(report)).not.toMatch(/synthetic|host-a|myshopify/)
    client.clear()
  })

  it('retries a failed check, keeps the skeleton, then hands over to the error page', async () => {
    vi.mocked(fetchOnboardingState).mockRejectedValue(new Error('unavailable'))
    const client = new QueryClient()
    render(gatedWithFallback(client))
    expect(screen.getByText('skeleton')).toBeTruthy()
    await screen.findByText('error-page', undefined, { timeout: 8_000 })
    // One check and two retries, each starting with its own token exchange.
    const exchanges = vi
      .mocked(globalThis.fetch)
      .mock.calls.filter(([url]) => url === '/api/auth/shopify/token-exchange')
    expect(exchanges).toHaveLength(3)
    const report = JSON.parse(
      await (beacon.mock.calls[0][1] as Blob).text()
    ) as Record<string, unknown>
    expect(report).toMatchObject({ outcome: 'failed', retries: 2 })
    client.clear()
  }, 15_000)

  it('recovers on a retry without showing the error page', async () => {
    vi.mocked(fetchOnboardingState)
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValue(response as never)
    const client = new QueryClient()
    render(gatedWithFallback(client))
    await screen.findByText('ready:false', undefined, { timeout: 4_000 })
    expect(screen.queryByText('error-page')).toBeNull()
    client.clear()
  })
})

describe('embedded gate and dashboard cache integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bridge.idToken.mockResolvedValue('synthetic-token')
    // App Bridge installs itself on window before the app's scripts run.
    vi.stubGlobal('shopify', bridge)
    window.history.replaceState(
      null,
      '',
      '/ar/dashboard?shop=synthetic.myshopify.com&host=host-a'
    )
    clearEmbeddedAuthCaches()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify({ installed: true }))
    )
    vi.mocked(fetchOnboardingState).mockResolvedValue(response as never)
    vi.mocked(api.get).mockResolvedValue(response)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it.each(['ar', 'en'])(
    'seeds full state before %s dashboard mounts, including StrictMode replay',
    async (locale) => {
      window.history.replaceState(
        null,
        '',
        `/${locale}/dashboard?shop=synthetic.myshopify.com&host=host-a`
      )
      const client = new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: false } },
      })
      const view = render(tree(client))
      await screen.findByText('ready:false')
      expect(fetchOnboardingState).toHaveBeenCalledTimes(1)
      expect(api.get).toHaveBeenCalledTimes(2)
      expect(bridge.idToken).toHaveBeenCalledTimes(1)
      await waitFor(() =>
        expect(
          client.getQueryData(
            confirmationsListOptions({
              tab: 'all',
              dateRange: 'last_30_days',
              search: '',
            }).queryKey
          )
        ).toBeDefined()
      )
      expect(
        client.getQueryData(
          verificationOverviewOptions('last_30_days').queryKey
        )
      ).toBeDefined()
      expect(client.getQueryData(queryKeys.onboarding.state())).toEqual(
        response
      )
      view.unmount()
      render(tree(client))
      await screen.findByText('ready:false')
      expect(fetchOnboardingState).toHaveBeenCalledTimes(1)
      await act(async () => {
        await client.invalidateQueries({
          queryKey: queryKeys.onboarding.state(),
        })
      })
      expect(api.get).toHaveBeenCalledTimes(3)
      client.clear()
    }
  )

  it('retains root-entry redirect and preserves embedded parameters', async () => {
    window.history.replaceState(
      null,
      '',
      '/en?shop=synthetic.myshopify.com&host=host-a&akeed_perf=0'
    )
    const client = new QueryClient()
    render(tree(client, 'landing'))
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        '/en/dashboard?shop=synthetic.myshopify.com&host=host-a&akeed_perf=0'
      )
    )
    expect(screen.queryByText('ready:false')).toBeNull()
    expect(client.getQueryData(queryKeys.onboarding.state())).toEqual(response)
    client.clear()
  })

  it('refreshes subscription state at the app entry even with warm auth caches', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000 } },
    })
    const dashboard = render(tree(client))
    await screen.findByText('ready:false')
    dashboard.unmount()
    const freshState = {
      state: { ...response.state, billingCheckoutMode: 'hosted' },
    }
    vi.mocked(fetchOnboardingState).mockResolvedValue(freshState as never)
    window.history.replaceState(
      null,
      '',
      '/ar?shop=synthetic.myshopify.com&host=host-a'
    )

    render(tree(client, 'landing'))

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        '/ar/dashboard?shop=synthetic.myshopify.com&host=host-a'
      )
    )
    expect(fetchOnboardingState).toHaveBeenCalledTimes(2)
    expect(client.getQueryData(queryKeys.onboarding.state())).toEqual(
      freshState
    )
    client.clear()
  })

  it('redirects pending stores without mounting dashboard consumers', async () => {
    vi.mocked(fetchOnboardingState).mockResolvedValue({
      state: { onboardingStatus: 'pending' },
    } as never)
    const client = new QueryClient()
    render(tree(client))
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        '/ar/onboarding?shop=synthetic.myshopify.com&host=host-a'
      )
    )
    expect(api.get).not.toHaveBeenCalled()
    client.clear()
  })

  it('drops the old query cache and cannot render old permissions after a host change', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000 } },
    })
    const view = render(tree(client))
    await screen.findByText('ready:false')
    client.setQueryData(['private-old-data'], { secret: 'synthetic' })
    let resolve!: (value: never) => void
    vi.mocked(fetchOnboardingState).mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
    window.history.replaceState(
      null,
      '',
      '/ar/dashboard?shop=synthetic.myshopify.com&host=host-b'
    )
    view.rerender(tree(client))
    expect(screen.queryByText('ready:false')).toBeNull()
    await waitFor(() => expect(fetchOnboardingState).toHaveBeenCalledTimes(2))
    expect(client.getQueryData(['private-old-data'])).toBeUndefined()
    await act(async () => {
      resolve(response as never)
    })
    await screen.findByText('ready:false')
    client.clear()
  })
})
