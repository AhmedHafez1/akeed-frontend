import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type {
  DashboardOverview,
  NeedsActionItem,
  VerificationItem,
} from '../../../model/dashboard.model'
import { KpiCards } from './overview/KpiCards'
import { MessageFlowCard } from './overview/MessageFlowCard'
import { NeedsActionCard } from './overview/NeedsActionCard'
import { SettingsStatusLine } from './overview/SettingsStatusLine'
import { ConfirmationsCardList } from './confirmations/ConfirmationsCardList'
import { ConfirmationsTable } from './confirmations/ConfirmationsTable'
import { renderEmbedded } from './embeddedTestUtils'
import { resolveRowStatus } from '../../../domain/confirmationRowStatus'
import en from '../../../../../../public/messages/en.json'
import type { DepositSummary } from '@/features/deposits'

const confirmCapability = [
  { action: 'merchant_manual_confirmation' as const, supported: true },
]

/** What a hint says once its element (badge or icon) has keyboard focus. */
async function hintOf(element: HTMLElement) {
  const trigger = element.closest('button')
  if (!trigger) return undefined
  act(() => trigger.focus())
  const tooltip = await screen.findByRole('tooltip')
  const text = tooltip.textContent ?? undefined
  act(() => trigger.blur())
  await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
  return text
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(
    document.body
  )
})
afterEach(() => vi.restoreAllMocks())
function item(overrides: Partial<NeedsActionItem> = {}): NeedsActionItem {
  return {
    verification_id: 'v-1138',
    order_id: 'o-1138',
    external_order_id: '5551138',
    platform: 'shopify',
    order_number: '1138',
    customer_name: 'Abdelghany Hafez',
    customer_phone: '+201007611456',
    total_price: '2629.95',
    currency: 'USD',
    created_at: '2026-09-22T09:58:00Z',
    updated_at: '2026-09-23T10:00:00Z',
    reason: {
      type: 'no_reply_after_follow_up',
      since: '2026-09-22T10:00:00Z',
      hours: 48,
      failure_code: null,
    },
    capabilities: confirmCapability,
    ...overrides,
  }
}

describe('NeedsActionCard', () => {
  const props = {
    timeZone: 'UTC',
    canConfirm: true,
    onOpenDetails: vi.fn(),

    onRequestConfirm: vi.fn(),
    onViewAll: vi.fn(),
    onHandle: vi.fn(),
  }

  it('shows a positive empty state instead of an empty table', () => {
    renderEmbedded(
      <NeedsActionCard needsAction={{ count: 0, items: [] }} {...props} />
    )
    expect(screen.getByText('لا توجد طلبات تحتاج إجراء')).toBeTruthy()
    expect(screen.queryByRole('listitem')).toBeNull()
  })

  it('lists each order with its reason, total and actions', () => {
    const onRequestConfirm = vi.fn()
    renderEmbedded(
      <NeedsActionCard
        needsAction={{ count: 1, items: [item()] }}
        {...props}
        onRequestConfirm={onRequestConfirm}
      />
    )
    const row = screen.getByRole('listitem')
    expect(within(row).getByText('#1138')).toBeTruthy()
    // The table's word on the badge; why it waits on hover and in the note.
    expect(
      within(row).getByText('لم يرد').closest('[title]')?.getAttribute('title')
    ).toBe('لم يرد منذ 22 سبتمبر · أُرسل التذكير')
    expect(
      within(row).getByText('لم يرد منذ 22 سبتمبر · أُرسل التذكير')
    ).toBeTruthy()
    expect(within(row).getByText('US$ 2,629.95')).toBeTruthy()
    expect(within(row).getByText(/^طُلب 22 سبتمبر · 9:58/)).toBeTruthy()
    expect(within(row).queryByText(/آخر تحديث/)).toBeNull()

    // WhatsApp and Confirm sit in the card's "…" sheet, not on the card.
    expect(within(row).queryByRole('link', { name: /واتساب/ })).toBeNull()
    fireEvent.click(within(row).getByRole('button', { name: /#1138/ }))
    const sheet = screen.getByRole('dialog')
    const chat = within(sheet).getByRole('link', { name: /واتساب/ })
    expect(chat.getAttribute('href')).toBe('https://wa.me/201007611456')
    expect(chat.getAttribute('target')).toBe('_blank')

    fireEvent.click(within(sheet).getByRole('button', { name: /يدوياً/ }))
    expect(onRequestConfirm).toHaveBeenCalledWith({
      verificationId: 'v-1138',
      orderLabel: '#1138',
    })
  })

  it('shows the customer record on a card and no edge bar', () => {
    renderEmbedded(
      <NeedsActionCard
        needsAction={{
          count: 1,
          items: [
            item({
              customer_name: null,
              customer_history: {
                other_stores: 0,
                confirmed: 1,
                refused: 2,
                no_reply: 0,
              },
            }),
          ],
        }}
        {...props}
      />,
      'en'
    )
    const card = screen.getByRole('listitem')
    expect(within(card).getByText('No name')).toBeTruthy()
    expect(within(card).getByText('+20 100 761 1456')).toBeTruthy()
    expect(within(card).getByText('Risky')).toBeTruthy()
    expect(card.hasAttribute('data-attention')).toBe(false)
  })

  it('opens the order when the card is tapped, but not from "…"', () => {
    const onOpenDetails = vi.fn()
    const onHandle = vi.fn()
    renderEmbedded(
      <NeedsActionCard
        needsAction={{ count: 1, items: [item()] }}
        {...props}
        onOpenDetails={onOpenDetails}
        onHandle={onHandle}
      />,
      'en'
    )
    fireEvent.click(screen.getByRole('button', { name: /#1138/ }))
    fireEvent.click(screen.getByRole('dialog'))
    expect(onOpenDetails).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Abdelghany Hafez'))
    expect(onOpenDetails).toHaveBeenCalledExactlyOnceWith('v-1138')
    expect(onHandle).not.toHaveBeenCalled()
  })

  it('opens a change request in its request view when the card is tapped', () => {
    const onOpenDetails = vi.fn()
    const onHandle = vi.fn()
    renderEmbedded(
      <NeedsActionCard
        needsAction={{
          count: 1,
          items: [
            item({
              reason: {
                type: 'change_requested',
                since: '2026-09-22T10:00:00Z',
                hours: 2,
                failure_code: null,
              },
              change_request: {
                id: 'cr-1',
                opened_at: '2026-09-22T10:00:00Z',
                confirmation_cycle: 1,
                acknowledgment: { status: 'done', reason: null },
                reconfirmation: {
                  state: null,
                  scheduled_for: null,
                  last_error: null,
                },
              },
            } as Partial<NeedsActionItem>),
          ],
        }}
        {...props}
        onOpenDetails={onOpenDetails}
        onHandle={onHandle}
      />,
      'en'
    )
    fireEvent.click(screen.getByText('Abdelghany Hafez'))
    expect(onHandle).toHaveBeenCalledExactlyOnceWith('v-1138')
    expect(onOpenDetails).not.toHaveBeenCalled()
  })

  it('explains a failed delivery and offers no WhatsApp chat', () => {
    renderEmbedded(
      <NeedsActionCard
        needsAction={{
          count: 1,
          items: [
            item({
              customer_name: null,
              reason: {
                type: 'delivery_failed',
                since: null,
                hours: null,
                failure_code: '131026',
              },
            }),
          ],
        }}
        {...props}
      />
    )
    expect(screen.getByText('فشل الإرسال')).toBeTruthy()
    expect(
      screen.getByText('لم تصل الرسالة: تعذّر على واتساب الوصول إلى الرقم')
    ).toBeTruthy()
    expect(screen.getByText('+20 100 761 1456')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /واتساب/ })).toBeNull()
  })

  it('explains a message that never went out', () => {
    renderEmbedded(
      <NeedsActionCard
        needsAction={{
          count: 1,
          items: [
            item({
              reason: {
                type: 'send_failed',
                since: null,
                hours: null,
                failure_code: null,
              },
            }),
          ],
        }}
        {...props}
      />,
      'en'
    )
    expect(screen.getByText('Failed to send')).toBeTruthy()
    expect(screen.getByText('Message not sent')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  })

  it('lists at most three orders', () => {
    renderEmbedded(
      <NeedsActionCard
        needsAction={{
          count: 5,
          items: [1, 2, 3, 4, 5].map((n) =>
            item({ verification_id: `v-${n}`, order_number: `${n}` })
          ),
        }}
        {...props}
      />
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('hides manual confirmation from viewers', () => {
    renderEmbedded(
      <NeedsActionCard
        needsAction={{ count: 1, items: [item()] }}
        {...props}
        canConfirm={false}
      />,
      'en'
    )
    expect(screen.queryByRole('button', { name: /manually/i })).toBeNull()
    expect(
      screen.getByText('No reply since Sep 22 · Reminder sent')
    ).toBeTruthy()
  })
})

const funnel: DashboardOverview['funnel'] = {
  sent: { count: 28, percent_of_sent: 100 },
  delivered: { count: 27, percent_of_sent: 96.4 },
  read: { count: 25, percent_of_sent: 89.3 },
  replied: { count: 25, percent_of_sent: 89.3 },
  confirmed: 19,
  customer_canceled: 6,
  no_reply_yet: 3,
}

describe('MessageFlowCard', () => {
  it('shows each step with its share of sent and the outcome legend', () => {
    renderEmbedded(<MessageFlowCard funnel={funnel} />)
    expect(screen.getByText('وصلت')).toBeTruthy()
    expect(screen.getByText('96%', { exact: false })).toBeTruthy()
    expect(screen.getByText('أكّد 19')).toBeTruthy()
    expect(screen.getByText('ألغى 6')).toBeTruthy()
    expect(screen.getByText('لم يرد بعد 3')).toBeTruthy()
  })

  it('says so when nothing was sent', () => {
    renderEmbedded(
      <MessageFlowCard
        funnel={{
          ...funnel,
          sent: { count: 0, percent_of_sent: null },
          delivered: { count: 0, percent_of_sent: null },
          read: { count: 0, percent_of_sent: null },
          replied: { count: 0, percent_of_sent: null },
          confirmed: 0,
          customer_canceled: 0,
          no_reply_yet: 0,
        }}
      />,
      'en'
    )
    expect(
      screen.getByText('No messages sent in this period yet.')
    ).toBeTruthy()
  })
})

describe('KpiCards', () => {
  it('shows the three counts as LTR numbers', () => {
    renderEmbedded(
      <KpiCards
        kpis={{
          confirmed: {
            count: 19,
            value: [{ currency: 'USD', amount: '4500.50' }],
          },
          canceled_before_shipping: { count: 6 },
          confirmation_rate: { rate: 67.9, confirmed: 19, sent: 28 },
        }}
      />
    )
    const confirmed = screen.getByText('19')
    expect(confirmed.closest('bdi')?.getAttribute('dir')).toBe('ltr')
    expect(screen.getByText('6')).toBeTruthy()
    expect(screen.getByText('68%')).toBeTruthy()
  })

  it('reads an empty rate as a dash, not 0%', () => {
    renderEmbedded(
      <KpiCards
        kpis={{
          confirmed: { count: 0, value: [] },
          canceled_before_shipping: { count: 0 },
          confirmation_rate: { rate: null, confirmed: 0, sent: 0 },
        }}
      />,
      'en'
    )
    expect(screen.getByText('—')).toBeTruthy()
  })
})

describe('SettingsStatusLine', () => {
  it('reads the real settings, with state for screen readers', () => {
    const onEdit = vi.fn()
    renderEmbedded(
      <SettingsStatusLine
        settings={{
          auto_verify_enabled: true,
          follow_up_enabled: true,
          follow_up_delay_minutes: 360,
          quiet_hours_enabled: true,
          quiet_hours_start: '21:00',
          quiet_hours_end: '09:00',
        }}
        onEdit={onEdit}
      />
    )
    const items = screen
      .getAllByRole('listitem')
      .map((node) => node.textContent)
    // Tests run at phone width: the short wording, and the edit button is
    // the pencil alone with its full name for screen readers.
    expect(items).toEqual([
      'تأكيد تلقائي (مفعّل)',
      'تذكير بعد 6 ساعات (مفعّل)',
      'هدوء 9م–9ص (مفعّل)',
    ])
    const edit = screen.getByRole('button', { name: 'تعديل إعدادات التأكيد' })
    expect(edit.textContent).toBe('')
    fireEvent.click(edit)
    expect(onEdit).toHaveBeenCalled()
  })

  it('uses the short reminder wording on a phone', () => {
    renderEmbedded(
      <SettingsStatusLine
        settings={{
          auto_verify_enabled: true,
          follow_up_enabled: true,
          follow_up_delay_minutes: 120,
          quiet_hours_enabled: false,
          quiet_hours_start: null,
          quiet_hours_end: null,
        }}
        onEdit={vi.fn()}
      />,
      'en'
    )
    expect(
      screen.getAllByRole('listitem').map((node) => node.textContent)
    ).toEqual(['Auto-confirm (On)', 'Reminder 2h (On)', 'No quiet hours (Off)'])
  })

  it('says what is off', () => {
    renderEmbedded(
      <SettingsStatusLine
        settings={{
          auto_verify_enabled: false,
          follow_up_enabled: false,
          follow_up_delay_minutes: 120,
          quiet_hours_enabled: false,
          quiet_hours_start: null,
          quiet_hours_end: null,
        }}
        onEdit={vi.fn()}
      />,
      'en'
    )
    expect(
      screen.getAllByRole('listitem').map((node) => node.textContent)
    ).toEqual([
      'Auto-confirm off (Off)',
      'Reminder off (Off)',
      'No quiet hours (Off)',
    ])
  })
})

function listRow(overrides: Partial<VerificationItem> = {}): VerificationItem {
  return {
    id: 'v-1',
    status: 'confirmed',
    reason: null,
    order_id: 'o-1',
    order_number: '1137',
    is_test: false,
    customer_name: 'Guest',
    customer_phone: '+201148675077',
    total_price: '49.95',
    currency: 'USD',
    created_at: '2026-09-16T06:49:00Z',
    last_sent_at: '2026-09-16T06:49:00Z',
    delivered_at: null,
    read_at: null,
    confirmed_at: '2026-09-16T07:00:00Z',
    canceled_at: null,
    expired_at: null,
    no_reply_at: null,
    follow_up_attempts: 0,
    follow_up_sent_at: null,
    platform: 'shopify',
    external_order_id: '5551137',
    updated_at: '2026-09-16T06:49:00Z',
    ...overrides,
  }
}

describe.each([
  ['table', ConfirmationsTable],
  ['cards', ConfirmationsCardList],
] as const)(
  'Shopify cancellations in the confirmations %s',
  (_layout, List) => {
    const props = {
      timeZone: 'UTC',
      canWrite: true,
      canRetry: true,
      actingId: null,
      handlers: {
        onOpenDetails: vi.fn(),
        onRequestConfirm: vi.fn(),
        onRequestCancel: vi.fn(),
        onRetry: vi.fn(),
        onToggleAutoCancel: vi.fn(),
      },
    }
    const automatic = {
      status: 'canceled',
      cancellation_source: 'automatic_no_reply',
      cancellation_operation: { status: 'applied' },
      canceled_in_store: true,
    } as const
    const verified = { status: 'verified', reason: null } as const

    it.each([
      ['automatic', automatic, true],
      [
        'customer',
        { status: 'canceled', customer_cancellation: verified },
        false,
      ],
      [
        'automatic with a customer result',
        { ...automatic, customer_cancellation: verified },
        true,
      ],
    ] as const)(
      'shows one status badge with Shopify for a verified %s cancellation',
      async (_source, fields, showsReason) => {
        renderEmbedded(<List rows={[listRow(fields)]} {...props} />)
        expect(screen.queryByText('أُلغي في Shopify')).toBeNull()
        expect(screen.queryByText('أُلغي لعدم الرد')).toBeNull()
        const hint = await hintOf(screen.getByText('ملغي'))
        expect(hint).toContain('أُلغي في Shopify')
        expect(hint?.includes('أُلغي لعدم الرد')).toBe(showsReason)
      }
    )

    it('marks a failed Shopify cancellation with an amber icon that says why', () => {
      renderEmbedded(
        <List
          rows={[
            listRow({
              status: 'canceled',
              customer_cancellation: { status: 'failed', reason: 'paid' },
            }),
          ]}
          {...props}
        />
      )
      expect(screen.getAllByText('ملغي')).toHaveLength(1)
      const warning = screen.getByRole('button', {
        name: /تعذّر الإلغاء في Shopify/,
      })
      expect(warning.getAttribute('aria-label')).toContain(
        'سُجّل الطلب كمدفوع في Shopify.'
      )
    })

    it.each([
      ['an unanswered order', { status: 'no_reply' }],
      [
        'a failed customer cancellation',
        {
          status: 'canceled',
          customer_cancellation: { status: 'failed', reason: 'paid' },
        },
      ],
      [
        'an unverified automatic cancellation',
        {
          ...automatic,
          cancellation_operation: {
            status: 'pending_provider_operation',
            providerOperationId: 'cancel-1',
          },
        },
      ],
      ['a non-Shopify cancellation', { ...automatic, platform: 'woocommerce' }],
    ] as const)('omits the Shopify badge for %s', (_case, fields) => {
      renderEmbedded(<List rows={[listRow(fields)]} {...props} />)
      expect(screen.queryByText('أُلغي في Shopify')).toBeNull()
    })

    it('keeps the late-reply warning alongside the verified badge', async () => {
      renderEmbedded(
        <List
          rows={[
            listRow({
              ...automatic,
              action_reason: 'late_reply_after_auto_cancel',
            }),
          ]}
          {...props}
        />,
        'en'
      )
      const hint = await hintOf(screen.getByText('Confirmed after cancel'))
      expect(hint).toContain('Canceled in Shopify')
      expect(hint).toContain('Canceled for no reply')
    })
  }
)

describe('ConfirmationsTable', () => {
  const tableProps = {
    timeZone: 'UTC',
    canWrite: true,
    canRetry: true,
    actingId: null,
    handlers: {
      onOpenDetails: vi.fn(),

      onRequestConfirm: vi.fn(),
      onRequestCancel: vi.fn(),
      onRetry: vi.fn(),

      onToggleAutoCancel: vi.fn(),
    },
  }

  it('keeps status timestamps and replaces the update column with message totals', async () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[listRow({ follow_up_sent_at: '2026-09-16T07:00:00Z' })]}
        {...tableProps}
      />,
      'en'
    )

    expect(await hintOf(screen.getByText('Confirmed'))).toBe(
      'Sep 16, 2026, 7:00 AM'
    )
    expect(
      screen.getByText('Sent').closest('[title]')?.getAttribute('title')
    ).toBe('Sep 16, 2026, 7:00 AM')
    const table = screen.getByRole('table')
    expect(
      within(table).getByRole('columnheader', { name: 'Order time' })
    ).toBeTruthy()
    expect(
      within(table).getByRole('columnheader', { name: 'Messages' })
    ).toBeTruthy()
    const cells = within(within(table).getAllByRole('row')[1]).getAllByRole(
      'cell'
    )
    expect(cells[1].textContent).toBe('Sep 16 · 6:49 AM')
    expect(cells[6].textContent).toBe('—')
  })

  it('marks a number WhatsApp could not deliver to on one line, with the call hint in the tooltip', async () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            status: 'no_whatsapp',
            confirmed_at: null,
            action_reason: 'no_whatsapp',
            failure_code: '131026',
            no_whatsapp_at: '2026-09-16T07:05:00Z',
          }),
        ]}
        {...tableProps}
      />,
      'en'
    )

    const badge = screen.getByText('WhatsApp undeliverable')
    expect(await hintOf(badge)).toBe(
      'Since Sep 16, 2026, 7:05 AM, WhatsApp couldn’t deliver to this number. It may not be on WhatsApp, or the customer needs to update WhatsApp or accept its latest terms. Call the customer to confirm.'
    )
    const cells = within(
      within(screen.getByRole('table')).getAllByRole('row')[1]
    ).getAllByRole('cell')
    // The status cell holds the badge only: no sub-line in a table row.
    expect(cells[4].querySelectorAll('p')).toHaveLength(0)
    expect(screen.queryByText('Call the customer')).toBeNull()
  })

  it('says why a send failed on hover', async () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[listRow({ status: 'failed', confirmed_at: null })]}
        {...tableProps}
      />,
      'en'
    )

    expect(await hintOf(screen.getByText('Failed to send'))).toBe(
      'Failed to send: message not sent'
    )
  })

  it('does not show a status tooltip when there is nothing to add', async () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[listRow({ status: 'awaiting_start', confirmed_at: null })]}
        {...tableProps}
      />,
      'en'
    )

    expect(await hintOf(screen.getByText('Awaiting start'))).toBeUndefined()
  })

  it('shows nameless customers and phone in separate one-line table cells', () => {
    renderEmbedded(<ConfirmationsTable rows={[listRow()]} {...tableProps} />)
    const table = screen.getByRole('table')
    expect(
      within(table).getByRole('columnheader', { name: 'الهاتف' })
    ).toBeTruthy()
    const row = within(table).getAllByRole('row')[1]
    const cells = within(row).getAllByRole('cell')
    expect(cells[2].textContent).toBe('بدون اسم')
    expect(cells[3].textContent).toBe('+20 114 867 5077')
    expect(cells[2].querySelectorAll('p')).toHaveLength(0)
    expect(screen.queryByText('Guest')).toBeNull()
    expect(screen.getByText('مؤكد')).toBeTruthy()
    const link = screen.getByRole('link', { name: /#1137/ })
    expect(link.getAttribute('href')).toBe('shopify://admin/orders/5551137')
  })

  it('strikes through a canceled amount and keeps chat in the sheet of the row that needs it', () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            id: 'v-2',
            status: 'canceled',
            cancellation_source: 'customer',
          }),
          listRow({
            id: 'v-3',
            order_number: '1138',
            status: 'read',
            confirmed_at: null,
            action_reason: 'no_reply_after_follow_up',
            follow_up_sent_at: '2026-09-17T06:49:00Z',
          }),
        ]}
        {...tableProps}
      />
    )
    expect(screen.getByText('ملغي')).toBeTruthy()
    expect(screen.getByText('لم يرد')).toBeTruthy()
    expect(screen.queryByText('أُرسل التذكير')).toBeNull()
    const followUpBadge = screen.getByText('تم الإرسال')
    expect(followUpBadge.closest('[title]')?.getAttribute('title')).toMatch(
      /2026.*6:49/
    )
    // No action sits outside the "more" sheet; every row has one for its
    // details, and only 1138's offers the chat.
    expect(screen.queryAllByRole('link', { name: /واتساب/ })).toHaveLength(0)
    const more = screen.getAllByRole('button', { name: /مزيد من الإجراءات/ })
    expect(more).toHaveLength(2)
    fireEvent.click(more[1])
    expect(
      within(screen.getByRole('dialog')).getAllByRole('link', {
        name: /واتساب/,
      })
    ).toHaveLength(1)
  })

  it('names a held-back message "Scheduled" and says when it goes out', async () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            status: 'pending',
            confirmed_at: null,
            scheduled_for: '2026-10-01T06:00:00Z',
          }),
          listRow({
            id: 'v-2',
            order_number: '1138',
            status: 'pending',
            confirmed_at: null,
            scheduled_for: null,
          }),
        ]}
        {...tableProps}
      />
    )
    expect(await hintOf(screen.getByText('مجدول'))).toMatch(/^مجدول في /)
    expect(await hintOf(screen.getByText('قيد الانتظار'))).toBeUndefined()
  })

  it('offers confirmed orders a WhatsApp link with the shipping message typed in', () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({ customer_name: 'Ahmed' }),
          listRow({ id: 'v-test', order_number: '1139', is_test: true }),
        ]}
        {...tableProps}
      />
    )
    // The test order's sheet holds its details only, never the shipping link.
    const more = screen.getAllByRole('button', { name: /مزيد من الإجراءات/ })
    expect(more).toHaveLength(2)
    fireEvent.click(more[0])
    const links = within(screen.getByRole('dialog')).getAllByRole('link', {
      name: /بيانات الشحن/,
    })
    expect(links).toHaveLength(1)
    const href = links[0].getAttribute('href') ?? ''
    expect(href.startsWith('https://wa.me/201148675077?text=')).toBe(true)
    const text = decodeURIComponent(href.split('?text=')[1])
    expect(text).toContain('Ahmed')
    expect(text).toContain('#1137')
    expect(text).toContain('رقم التتبع')
  })

  it('offers every row its details and marks a risky customer', () => {
    const onOpenDetails = vi.fn()
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            customer_history: {
              other_stores: 0,
              confirmed: 1,
              refused: 2,
              no_reply: 0,
            },
          }),
          listRow({
            id: 'v-new',
            order_number: '1140',
            customer_history: {
              other_stores: 0,
              confirmed: 0,
              refused: 0,
              no_reply: 0,
            },
          }),
        ]}
        {...tableProps}
        handlers={{ ...tableProps.handlers, onOpenDetails }}
      />
    )
    // One line per row: the verdict is a badge, the counts its tooltip.
    const risk = screen.getByText('غير ملتزم')
    expect(risk.closest('.Polaris-Badge')).not.toBeNull()
    expect(risk.closest('[title]')?.getAttribute('title')).toBe(
      'أكّد 1 من 3 طلبات'
    )
    expect(screen.queryByText('عميل جديد')).toBeNull()

    fireEvent.click(
      screen.getByRole('button', { name: 'مزيد من الإجراءات للطلب #1140' })
    )
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'عرض التفاصيل',
      })
    )
    expect(onOpenDetails).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'v-new' })
    )
  })

  it('opens the more actions in a sheet and runs the chosen one', () => {
    const onRequestConfirm = vi.fn()
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            id: 'v-3',
            order_number: '1138',
            status: 'read',
            confirmed_at: null,
            action_reason: 'no_reply_after_follow_up',
            capabilities: confirmCapability,
          }),
        ]}
        {...tableProps}
        handlers={{ ...tableProps.handlers, onRequestConfirm }}
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'مزيد من الإجراءات للطلب #1138' })
    )
    const sheet = screen.getByRole('dialog')
    fireEvent.click(within(sheet).getByRole('button', { name: 'تأكيد يدوي' }))
    expect(onRequestConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'v-3' }),
      '#1138'
    )
  })

  it('offers cancel for an unanswered order before it escalates', () => {
    const onRequestCancel = vi.fn()
    const cancelCapabilities = [
      ...confirmCapability,
      { action: 'merchant_no_reply_cancellation' as const, supported: true },
    ]
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            id: 'v-3',
            order_number: '1138',
            status: 'read',
            confirmed_at: null,
            action_reason: 'no_reply_after_follow_up',
            capabilities: cancelCapabilities,
          }),
          listRow({
            id: 'v-4',
            order_number: '1139',
            status: 'failed',
            confirmed_at: null,
            action_reason: 'delivery_failed',
            capabilities: cancelCapabilities,
          }),
        ]}
        {...tableProps}
        handlers={{ ...tableProps.handlers, onRequestCancel }}
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'مزيد من الإجراءات للطلب #1138' })
    )
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'إلغاء الطلب',
      })
    )
    expect(onRequestCancel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'v-3' }),
      '#1138'
    )
  })
  it('keeps cancel away from an order whose message never arrived', () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            id: 'v-4',
            order_number: '1139',
            status: 'failed',
            confirmed_at: null,
            action_reason: 'delivery_failed',
            capabilities: [
              ...confirmCapability,
              {
                action: 'merchant_no_reply_cancellation' as const,
                supported: true,
              },
            ],
          }),
        ]}
        {...tableProps}
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'مزيد من الإجراءات للطلب #1139' })
    )
    const sheet = screen.getByRole('dialog')
    expect(
      within(sheet).getByRole('button', { name: 'تأكيد يدوي' })
    ).toBeTruthy()
    expect(
      within(sheet).queryByRole('button', { name: 'إلغاء الطلب' })
    ).toBeNull()
  })
})

describe('ConfirmationsCardList', () => {
  it('shows only the order time on a card', () => {
    renderEmbedded(
      <ConfirmationsCardList
        rows={[listRow()]}
        timeZone="UTC"
        canWrite
        canRetry
        actingId={null}
        handlers={{
          onOpenDetails: vi.fn(),

          onRequestConfirm: vi.fn(),
          onRequestCancel: vi.fn(),
          onRetry: vi.fn(),

          onToggleAutoCancel: vi.fn(),
        }}
      />,
      'en'
    )

    const card = within(screen.getByRole('listitem'))
    expect(card.getByText('Ordered Sep 16 · 6:49 AM')).toBeTruthy()
    expect(card.queryByText(/^Updated/)).toBeNull()
  })

  it('shows each order as a card with its status, total and actions', () => {
    renderEmbedded(
      <ConfirmationsCardList
        rows={[
          listRow({ customer_name: 'Ahmed' }),
          listRow({
            id: 'v-3',
            order_number: '1138',
            status: 'read',
            confirmed_at: null,
            action_reason: 'no_reply_after_follow_up',
            follow_up_sent_at: '2026-09-17T06:49:00Z',
          }),
        ]}
        timeZone="UTC"
        canWrite
        canRetry
        actingId={null}
        handlers={{
          onOpenDetails: vi.fn(),

          onRequestConfirm: vi.fn(),
          onRequestCancel: vi.fn(),
          onRetry: vi.fn(),

          onToggleAutoCancel: vi.fn(),
        }}
      />
    )
    const cards = screen.getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByText('مؤكد')).toBeTruthy()
    expect(within(cards[0]).getByText('US$ 49.95')).toBeTruthy()
    expect(within(cards[1]).getByText('لم يرد')).toBeTruthy()
    expect(within(cards[1]).getByText(/أُرسل التذكير .*17 سبتمبر/)).toBeTruthy()
    // The WhatsApp actions sit in each card's "…" sheet, not on the card.
    expect(
      screen.queryAllByRole('link', { name: /واتساب|الشحن/ })
    ).toHaveLength(0)
    fireEvent.click(
      within(cards[0]).getByRole('button', { name: /مزيد من الإجراءات/ })
    )
    expect(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: /بيانات الشحن/,
      })
    ).toBeTruthy()
  })

  function renderCards(rows: VerificationItem[]) {
    const onOpenDetails = vi.fn()
    renderEmbedded(
      <ConfirmationsCardList
        rows={rows}
        timeZone="UTC"
        canWrite
        canRetry
        actingId={null}
        handlers={{
          onOpenDetails,
          onRequestConfirm: vi.fn(),
          onRequestCancel: vi.fn(),
          onRetry: vi.fn(),
          onToggleAutoCancel: vi.fn(),
        }}
      />,
      'en'
    )
    return onOpenDetails
  }

  it('opens the details when the card itself is tapped', () => {
    const row = listRow({ customer_name: 'Ahmed' })
    const onOpenDetails = renderCards([row])
    fireEvent.click(screen.getByText('Ahmed'))
    expect(onOpenDetails).toHaveBeenCalledExactlyOnceWith(row)
  })

  it('leaves the details closed when "…" or the sheet is tapped', () => {
    const onOpenDetails = renderCards([listRow()])
    fireEvent.click(screen.getByRole('button', { name: /More actions/ }))
    const sheet = screen.getByRole('dialog')
    fireEvent.click(within(sheet).getByText('Send shipping info'))
    fireEvent.click(sheet)
    expect(onOpenDetails).not.toHaveBeenCalled()
  })

  it('keeps the phone on its own line when there is no name', () => {
    renderCards([listRow({ customer_name: null })])
    const card = within(screen.getByRole('listitem'))
    expect(card.getByText('No name')).toBeTruthy()
    expect(card.getAllByText(/^\+20/)).toHaveLength(1)
  })

  it('writes why an order waits, and marks one needing action', () => {
    renderCards([
      listRow({ customer_name: 'Ahmed' }),
      listRow({
        id: 'v-2',
        status: 'failed',
        confirmed_at: null,
        action_reason: 'delivery_failed',
      }),
    ])
    const [settled, failed] = screen.getAllByRole('listitem')
    expect(settled.hasAttribute('data-attention')).toBe(false)
    expect(failed.hasAttribute('data-attention')).toBe(true)
    const status = resolveRowStatus(
      listRow({
        status: 'failed',
        confirmed_at: null,
        action_reason: 'delivery_failed',
      }),
      { showStoreCancellation: true }
    )
    const [group, key] = status.sub!.split('.')
    const notes = en.dashboard.confirmations.status as unknown as Record<
      string,
      Record<string, string>
    >
    expect(within(failed).getByText(notes[group][key])).toBeTruthy()
  })

  it('marks a trusted customer and a risky one with badges', () => {
    renderCards([
      listRow({
        customer_history: {
          other_stores: 0,
          confirmed: 12,
          refused: 0,
          no_reply: 0,
        },
      }),
      listRow({
        id: 'v-2',
        customer_name: 'Karim Ali',
        customer_history: {
          other_stores: 0,
          confirmed: 1,
          refused: 2,
          no_reply: 0,
        },
      }),
    ])
    const [trusted, risky] = screen.getAllByRole('listitem')
    const trustedText = within(trusted).getByText('Trusted')
    expect(trustedText.closest('.Polaris-Badge')).not.toBeNull()
    expect(trustedText.closest('[title]')?.getAttribute('title')).toBe(
      'Confirmed 12 of 12 orders'
    )
    const riskText = within(risky).getByText('Risky')
    for (const label of [trustedText, riskText]) {
      expect(label.closest('[title]')?.querySelector('svg')).toBeNull()
    }
    expect(riskText.closest('.Polaris-Badge--toneWarning')).not.toBeNull()
    expect(trustedText.closest('.Polaris-Badge--toneSuccess')).not.toBeNull()
    expect(
      within(risky)
        .getByText('Karim Ali')
        .closest('div')
        ?.parentElement?.contains(riskText)
    ).toBe(true)
  })
})

describe('deposit access in the confirmations table', () => {
  function deposit(overrides: Partial<DepositSummary> = {}): DepositSummary {
    return {
      id: 'deposit-1',
      state: 'receipt_received',
      revision: 2,
      requestFailure: null,
      requestedAmountMinor: 10_000,
      receivedAmountMinor: null,
      currency: 'EGP',
      codToCollectMinor: null,
      orderTotalMinor: 504_700,
      handoffState: null,
      syncState: null,
      hasReceipt: true,
      receiptState: 'saved',
      dueAt: null,
      overdueAt: null,
      replyOutcome: null,
      allowedActions: ['received', 'reject', 'waive'],
      ...overrides,
    }
  }
  const review = listRow({
    id: 'v-review',
    status: 'awaiting_deposit',
    confirmed_at: null,
    customer_name: 'Mahmoud Adel',
    action_reason: 'deposit_receipt_review',
    deposit: deposit(),
  })
  const syncing = listRow({
    id: 'v-syncing',
    order_number: '1138',
    status: 'awaiting_deposit',
    confirmed_at: null,
    customer_name: 'Sara Nabil',
    deposit: deposit({
      state: 'received',
      receivedAmountMinor: 10_000,
      syncState: 'pending',
      handoffState: 'pending',
      allowedActions: [],
    }),
  })
  function props(canWrite = true) {
    return {
      timeZone: 'UTC',
      canWrite,
      canRetry: true,
      actingId: null,
      handlers: {
        onOpenDetails: vi.fn(),
        onRequestConfirm: vi.fn(),
        onRequestCancel: vi.fn(),
        onRetry: vi.fn(),
        onToggleAutoCancel: vi.fn(),
      },
    }
  }

  it('opens the details from the customer name and from Review receipt', () => {
    const p = props()
    renderEmbedded(<ConfirmationsTable rows={[review, syncing]} {...p} />, 'en')
    fireEvent.click(screen.getByRole('button', { name: /^Mahmoud Adel/ }))
    expect(p.handlers.onOpenDetails).toHaveBeenLastCalledWith(review)
    fireEvent.click(
      screen.getByRole('button', { name: 'Review receipt: #1137' })
    )
    expect(p.handlers.onOpenDetails).toHaveBeenCalledTimes(2)
    expect(p.handlers.onOpenDetails).toHaveBeenLastCalledWith(review)
  })

  it('shows Updating Shopify while an accepted deposit syncs, with no extra button', () => {
    renderEmbedded(<ConfirmationsTable rows={[syncing]} {...props()} />, 'en')
    expect(screen.getByText('Updating Shopify')).toBeTruthy()
    expect(screen.queryByText('Review receipt')).toBeNull()
    expect(screen.queryByText('Check deposit')).toBeNull()
  })

  it('offers Check deposit for a failed Shopify update', () => {
    renderEmbedded(
      <ConfirmationsTable
        rows={[
          listRow({
            status: 'awaiting_deposit',
            confirmed_at: null,
            action_reason: 'deposit_discount_failed',
            deposit: deposit({ state: 'received', syncState: 'failed' }),
          }),
        ]}
        {...props()}
      />,
      'en'
    )
    expect(screen.getByText('Shopify update failed')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Check deposit: #1137' })
    ).toBeTruthy()
  })

  it('lets a viewer open the details from the name, without a decision button', () => {
    const p = props(false)
    renderEmbedded(<ConfirmationsTable rows={[review]} {...p} />, 'en')
    expect(screen.queryByText('Review receipt')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Mahmoud Adel/ }))
    expect(p.handlers.onOpenDetails).toHaveBeenCalledWith(review)
  })

  it('reads in Arabic, right to left', () => {
    renderEmbedded(<ConfirmationsTable rows={[review, syncing]} {...props()} />)
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('button', { name: /^راجِع الإيصال/ })).toBeTruthy()
    expect(screen.getByText('جارٍ تحديث Shopify')).toBeTruthy()
    expect(screen.getByText('Mahmoud Adel').closest('bdi')).toBeTruthy()
  })

  it('keeps the phone card as it was: a tap opens the details, no extra button', () => {
    const p = props()
    renderEmbedded(<ConfirmationsCardList rows={[review]} {...p} />, 'en')
    expect(screen.queryByText('Review receipt')).toBeNull()
  })
})
