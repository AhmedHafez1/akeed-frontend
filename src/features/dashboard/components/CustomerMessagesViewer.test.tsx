import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@/shared/lib/http'
import { api } from '@/shared/lib/auth'
import type { VerificationItem } from '../model/dashboard.model'
import { renderStandalone } from '../skins/standalone/components/shared/standaloneTestUtils'
import {
  CustomerMessagesViewer,
  collectDisplayed,
  replyLink,
} from './CustomerMessagesViewer'
import { MessageIndicator } from './MessageControls'
import { useCustomerMessages } from '../domain/useCustomerMessages'

const row = {
  id: 'v1',
  customer_name: 'Mona',
  customer_phone: '+201005551234',
  order_number: '1234',
  customer_messages: {
    count: 3,
    unread_count: 2,
    latest_received_at: '2026-01-01T00:04:00Z',
  },
} as VerificationItem
const reply = { phone: '+201005551234', language: 'ar', shared: true }
const item = (id: string, read = false) => ({
  id,
  body: 'Test ' + id,
  received_at: '2026-01-01T00:04:00Z',
  merchant_read_at: read ? '2026-01-02T00:00:00Z' : null,
})
const rect = (top: number, height: number) =>
  ({ top, bottom: top + height, width: 360, height }) as DOMRect
afterEach(() => vi.restoreAllMocks())

function Harness() {
  const messages = useCustomerMessages([row], null)
  return (
    <>
      <MessageIndicator row={row} onOpen={messages.open} />
      {messages.active && (
        <CustomerMessagesViewer
          row={messages.active}
          timeZone="UTC"
          onClose={messages.close}
        />
      )}
    </>
  )
}

describe('Customer messages', () => {
  it('checks the contact and uses the dispatch language instead of the UI locale', () => {
    expect(decodeURIComponent(replyLink(row, reply)!)).toBe(
      'https://wa.me/201005551234?text=مرحبًا، بخصوص طلبك #1234'
    )
    expect(replyLink(row, null)).toBeNull()
    expect(replyLink(row, { ...reply, phone: '+123' })).toBeNull()
    expect(replyLink({ ...row, customer_phone: null }, reply)).toBeNull()
    expect(
      replyLink({ ...row, customer_phone: '+201005551235' }, reply)
    ).toBeNull()
  })
  it('ignores offscreen, hidden and barely exposed bubbles and can acknowledge a tall one', () => {
    const root = document.createElement('div')
    root.getBoundingClientRect = () => rect(40, 320)
    for (const [i, top] of [-40, 40, 351, 405].entries()) {
      const node = document.createElement('article')
      node.dataset.unreadId = 'id' + i
      node.getBoundingClientRect = () => rect(top, i === 1 ? 720 : 60)
      root.append(node)
    }
    const seen = new Set<string>()
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden')
    collectDisplayed(root, seen)
    expect(seen.size).toBe(0)
    visibility.mockReturnValue('visible')
    collectDisplayed(root, seen)
    expect([...seen]).toEqual(['id1'])
  })
  it('loads through the oldest unread page and only acknowledges visible message IDs on close', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    const get = vi
      .spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: [item('new')],
        reply,
        unread_count: 2,
        next_cursor: 'older',
      })
      .mockResolvedValueOnce({
        data: [item('first'), item('old', true)],
        reply,
        unread_count: 2,
        next_cursor: null,
      })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return this.getAttribute('role') === 'region'
          ? rect(0, 400)
          : rect(this.dataset.unreadId === 'first' ? 80 : 500, 60)
      }
    )
    renderStandalone(<Harness />, 'en')
    fireEvent.click(screen.getByRole('button', { name: /3 messages/ }))
    await screen.findByText('Test first')
    expect(get.mock.calls[1][0]).toContain('cursor=older')
    expect(screen.getAllByText('Unread')).toHaveLength(2)
    expect(screen.getByRole('link').getAttribute('href')).toContain(
      'https://wa.me/'
    )
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(post).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/api/verifications/v1/customer-messages/read',
        { message_ids: ['first'] }
      )
    )
    expect(post).toHaveBeenCalledTimes(1)
  })
  it('keeps failed loads unread and permits a clean retry', async () => {
    const get = vi
      .spyOn(api, 'get')
      .mockRejectedValueOnce(new ApiError('unavailable', 404))
      .mockResolvedValueOnce({
        data: [item('ok')],
        reply,
        unread_count: 1,
        next_cursor: null,
      })
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    renderStandalone(<Harness />, 'en')
    fireEvent.click(screen.getByRole('button', { name: /3 messages/ }))
    await screen.findByRole('alert')
    expect(post).not.toHaveBeenCalled()
    expect(screen.queryByRole('link')).toBeNull()
    fireEvent.click(screen.getByRole('alert').querySelector('button')!)
    await screen.findByText('Test ok')
    expect(get).toHaveBeenCalledTimes(2)
    expect(post).not.toHaveBeenCalled()
  })
  it('leaves an unfinished load unread', () => {
    vi.spyOn(api, 'get').mockImplementation(() => new Promise(() => {}))
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    renderStandalone(<Harness />, 'en')
    fireEvent.click(screen.getByRole('button', { name: /3 messages/ }))
    expect(screen.getByText('Loading messages…')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(post).not.toHaveBeenCalled()
  })
  it('does not render customer HTML, and disables reply when contact validation fails', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [{ ...item('x', true), body: '<b>hello</b>' }],
      reply: null,
      unread_count: 0,
      next_cursor: null,
    })
    renderStandalone(<Harness />, 'ar')
    fireEvent.click(screen.getByRole('button'))
    expect((await screen.findByText('<b>hello</b>')).getAttribute('dir')).toBe(
      'auto'
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('dialog').dir).toBe('rtl')
    expect(document.querySelector('[data-unread-id]')).toBeNull()
  })
})
