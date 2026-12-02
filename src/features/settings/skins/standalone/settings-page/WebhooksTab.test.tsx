import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NextIntlClientProvider } from 'next-intl'
import ar from '../../../../../../public/messages/ar.json'
import en from '../../../../../../public/messages/en.json'
import { ApiError } from '@/shared/lib/http'
import type {
  OutboundWebhookConfig,
  OutboundWebhookDelivery,
} from '../../../api/outboundWebhooksApi'
import { WebhooksTab } from './WebhooksTab'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@/shared/lib/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib/auth')>()),
  api,
}))

vi.mock('@/shared/hooks/useAkeedMode', () => ({
  useAkeedMode: () => ({
    mode: 'STANDALONE',
    isEmbedded: false,
    isStandalone: true,
    isLoading: false,
    shopify: null,
  }),
}))

const copy = en.settings.standalone.page.webhooks
const SECRET = 'whsec_VGhpc0lzQVRlc3RTZWNyZXRPbmx5Tm90UmVhbDAwMA'
const URL_VALUE = 'https://shop.example.com/akeed'

function config(
  overrides: Partial<OutboundWebhookConfig> = {}
): OutboundWebhookConfig {
  return {
    url: URL_VALUE,
    enabled: true,
    events: ['order.confirmed', 'order.canceled'],
    secretLast4: 'a1b2',
    secretRotatedAt: '2026-11-30T10:00:00.000Z',
    createdAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
    ...overrides,
  }
}

function delivery(
  overrides: Partial<OutboundWebhookDelivery> = {}
): OutboundWebhookDelivery {
  return {
    id: 'evt_1',
    type: 'order.confirmed',
    orderReference: '#Shop-7781',
    state: 'delivered',
    attempts: 1,
    lastStatusCode: 200,
    lastErrorCode: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    lastAttemptAt: '2026-12-01T09:00:01.000Z',
    nextAttemptAt: null,
    deliveredAt: '2026-12-01T09:00:01.000Z',
    ...overrides,
  }
}

let saved: OutboundWebhookConfig | null
let deliveries: OutboundWebhookDelivery[]

function mockGets() {
  api.get.mockImplementation((url: string) =>
    Promise.resolve(
      url.startsWith('/api/outbound-webhooks/deliveries')
        ? { deliveries }
        : { config: saved }
    )
  )
}

function renderTab({
  readOnly = false,
  locale = 'en',
}: { readOnly?: boolean; locale?: 'en' | 'ar' } = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const messages = locale === 'ar' ? ar : en
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  )
  return render(<WebhooksTab readOnly={readOnly} />, { wrapper })
}

const urlInput = () => screen.getByLabelText(copy.url)
const saveButton = () => screen.getByRole('button', { name: copy.save })

beforeEach(() => {
  vi.clearAllMocks()
  saved = config()
  deliveries = [
    delivery(),
    delivery({
      id: 'evt_2',
      type: 'order.canceled',
      orderReference: 'EXT-2',
      state: 'pending',
      attempts: 2,
      lastStatusCode: 503,
      deliveredAt: null,
    }),
    delivery({
      id: 'evt_3',
      type: 'webhook.test',
      orderReference: null,
      state: 'failed',
      lastStatusCode: 404,
      deliveredAt: null,
    }),
  ]
  mockGets()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('WebhooksTab', () => {
  it('shows the saved endpoint, the secret ending and recent deliveries', async () => {
    renderTab()

    expect(await screen.findByDisplayValue(URL_VALUE)).toBeTruthy()
    expect(screen.getByText('whsec_…a1b2').getAttribute('dir')).toBe('ltr')
    expect(screen.queryByText(SECRET)).toBeNull()

    const list = await screen.findByRole('list', { name: copy.recent })
    const [confirmed, retrying, test] = within(list).getAllByRole('listitem')
    expect(within(confirmed).getByText(copy.type.confirmed)).toBeTruthy()
    expect(within(confirmed).getByText('#Shop-7781')).toBeTruthy()
    expect(within(confirmed).getByText(copy.state.delivered)).toBeTruthy()
    expect(within(retrying).getByText(copy.state.retrying)).toBeTruthy()
    expect(within(test).getByText(copy.type.test)).toBeTruthy()
    expect(within(test).getByText(copy.state.failed)).toBeTruthy()
    expect(api.get).toHaveBeenCalledWith(
      '/api/outbound-webhooks/deliveries?limit=10',
      { signal: expect.any(AbortSignal) }
    )
    // Nothing changed yet: save waits for an edit, test is ready.
    expect(saveButton().hasAttribute('disabled')).toBe(true)
    expect(
      screen.getByRole('button', { name: copy.test }).hasAttribute('disabled')
    ).toBe(false)
  })

  it('creates an endpoint and shows the new secret once', async () => {
    saved = null
    api.put.mockImplementation(() => {
      saved = config()
      return Promise.resolve({ config: saved, signingSecret: SECRET })
    })
    renderTab()

    await waitFor(() => expect(urlInput().hasAttribute('disabled')).toBe(false))
    expect(screen.queryByRole('button', { name: copy.test })).toBeNull()
    fireEvent.change(urlInput(), { target: { value: `  ${URL_VALUE}  ` } })
    fireEvent.click(saveButton())

    const dialog = await screen.findByRole('dialog')
    expect(api.put).toHaveBeenCalledWith('/api/outbound-webhooks', {
      url: URL_VALUE,
      enabled: true,
      events: ['order.confirmed', 'order.canceled'],
    })
    expect(within(dialog).getByText(SECRET).getAttribute('dir')).toBe('ltr')

    fireEvent.click(
      within(dialog)
        .getAllByRole('button', { name: copy.secretDialog.done })
        .at(-1)!
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText(SECRET)).toBeNull()
  })

  it('checks the address and events before calling the API', async () => {
    saved = null
    renderTab()
    await waitFor(() => expect(urlInput().hasAttribute('disabled')).toBe(false))

    fireEvent.click(saveButton())
    expect(await screen.findByText(copy.errors.urlRequired)).toBeTruthy()
    expect(urlInput().getAttribute('aria-invalid')).toBe('true')

    fireEvent.change(urlInput(), { target: { value: URL_VALUE } })
    fireEvent.click(screen.getByLabelText(copy.event.confirmed))
    fireEvent.click(screen.getByLabelText(copy.event.canceled))
    fireEvent.click(saveButton())
    expect(await screen.findByText(copy.errors.eventsRequired)).toBeTruthy()
    expect(api.put).not.toHaveBeenCalled()
  })

  it('shows a backend address error under the field', async () => {
    api.put.mockRejectedValue(
      new ApiError('private', 400, 'OUTBOUND_WEBHOOK_URL_NOT_PUBLIC')
    )
    renderTab()
    await screen.findByDisplayValue(URL_VALUE)

    fireEvent.change(urlInput(), {
      target: { value: 'https://internal.example.com/hook' },
    })
    fireEvent.click(saveButton())

    const message = await screen.findByText(
      copy.errors.OUTBOUND_WEBHOOK_URL_NOT_PUBLIC
    )
    expect(urlInput().getAttribute('aria-describedby')).toBe(message.id)
  })

  it('reports a test delivery and an unreachable server', async () => {
    api.post.mockResolvedValueOnce({
      eventId: 'evt_t',
      delivered: true,
      statusCode: 204,
      errorCode: null,
    })
    renderTab()
    await screen.findByDisplayValue(URL_VALUE)

    fireEvent.click(screen.getByRole('button', { name: copy.test }))
    expect(
      await screen.findByText(copy.testDelivered.replace('{status}', '204'))
    ).toBeTruthy()
    expect(api.post).toHaveBeenCalledWith('/api/outbound-webhooks/test', {})

    api.post.mockResolvedValueOnce({
      eventId: 'evt_u',
      delivered: false,
      statusCode: null,
      errorCode: 'timeout',
    })
    fireEvent.click(screen.getByRole('button', { name: copy.test }))
    expect(await screen.findByText(copy.testUnreachable)).toBeTruthy()
  })

  it('rotates the secret after confirming and shows the new one', async () => {
    api.post.mockResolvedValue({ config: config(), signingSecret: SECRET })
    renderTab()
    await screen.findByDisplayValue(URL_VALUE)

    fireEvent.click(screen.getByRole('button', { name: copy.rotate }))
    const confirm = await screen.findByRole('dialog')
    expect(within(confirm).getByText(copy.rotateDialog.body)).toBeTruthy()
    fireEvent.click(
      within(confirm).getByRole('button', { name: copy.rotateDialog.confirm })
    )

    expect(await screen.findByText(SECRET)).toBeTruthy()
    expect(api.post).toHaveBeenCalledWith(
      '/api/outbound-webhooks/rotate-secret',
      {}
    )
  })

  it('removes the webhook after confirming', async () => {
    api.delete.mockImplementation(() => {
      saved = null
      return Promise.resolve(undefined)
    })
    renderTab()
    await screen.findByDisplayValue(URL_VALUE)

    fireEvent.click(screen.getByRole('button', { name: copy.remove }))
    const confirm = await screen.findByRole('dialog')
    fireEvent.click(
      within(confirm).getByRole('button', { name: copy.removeDialog.confirm })
    )

    await waitFor(() =>
      expect(api.delete).toHaveBeenCalledWith('/api/outbound-webhooks')
    )
    await waitFor(() =>
      expect(screen.queryByRole('list', { name: copy.recent })).toBeNull()
    )
    expect(screen.queryByText('whsec_…a1b2')).toBeNull()
  })

  it('lets viewers read without any write action', async () => {
    renderTab({ readOnly: true })
    await screen.findByDisplayValue(URL_VALUE)

    expect(urlInput().hasAttribute('disabled')).toBe(true)
    expect(screen.queryByRole('button', { name: copy.save })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.test })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.rotate })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.remove })).toBeNull()
    expect(await screen.findByRole('list', { name: copy.recent })).toBeTruthy()
  })

  it('offers a retry when the endpoint cannot be loaded', async () => {
    api.get.mockRejectedValueOnce(new ApiError('down', 500))
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: copy.retry }))
    expect(await screen.findByDisplayValue(URL_VALUE)).toBeTruthy()
  })

  it('renders in Arabic with the guide link to the localized page', async () => {
    renderTab({ locale: 'ar' })
    await screen.findByDisplayValue(URL_VALUE)

    const arCopy = ar.settings.standalone.page.webhooks
    const guide = screen.getByRole('link', { name: new RegExp(arCopy.guide) })
    expect(guide.getAttribute('href')).toBe('/ar/docs/webhooks')
    expect(screen.getByLabelText(arCopy.url).getAttribute('dir')).toBe('ltr')
  })
})
