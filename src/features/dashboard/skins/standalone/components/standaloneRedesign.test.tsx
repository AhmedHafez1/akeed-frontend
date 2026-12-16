import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type {
  ConfirmationsTab,
  DashboardOverview,
  VerificationItem,
} from '@/features/dashboard/model/dashboard.model'
import {
  FollowUpCell,
  OrderCell,
  StatusCell,
  StatusNote,
} from './confirmations/confirmationCells'
import { ConfirmationsList } from './confirmations/ConfirmationsList'
import { ConfirmationsToolbar } from './confirmations/ConfirmationsToolbar'
import { MessageFlowCard } from './overview/MessageFlowCard'
import { NeedsActionCard } from './overview/NeedsActionCard'
import { StatusBadge } from '@/shared/ui/status-badge'
import { renderStandalone } from './shared/standaloneTestUtils'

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
const counts: Record<ConfirmationsTab, number> = {
  all: 38,
  needs_action: 2,
  change_requested: 0,
  no_whatsapp: 1,
  confirmed: 18,
  canceled: 4,
}

function renderToolbar(onTabChange = vi.fn()) {
  renderStandalone(
    <ConfirmationsToolbar
      tab="all"
      tabCounts={counts}
      onTabChange={onTabChange}
      panelId="panel"
      tabIdPrefix="tabs"
      searchInput=""
      isSearchValid
      onSearchChange={vi.fn()}
      onSearchClear={vi.fn()}
    />,
    'en'
  )
  return onTabChange
}

describe('ConfirmationsToolbar', () => {
  it('exposes real tabs with the selection and hides zero counts', () => {
    renderToolbar()
    const tabs = screen.getAllByRole('tab')
    expect(screen.getByRole('tablist')).toBeTruthy()
    expect(tabs).toHaveLength(6)
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(tabs[0].getAttribute('aria-controls')).toBe('panel')
    expect(tabs[1].getAttribute('aria-selected')).toBe('false')
    expect(tabs[1].textContent).toBe('Needs action2')
    // Failed rows live under "Needs action"; there is no Failed tab.
    expect(tabs.map((tab) => tab.textContent)).not.toContain('Failed')
    // Change requests follow Needs action; a zero count is hidden.
    expect(tabs[2].textContent).toBe('Change requests')
    // WhatsApp undeliverable has its own tab, its count marked like Needs action.
    expect(tabs[3].textContent).toBe('WhatsApp undeliverable1')
    expect(tabs[3].querySelector('span')?.className).toContain(
      'bg-ak-warning-soft'
    )
  })

  it('moves with the arrow keys and focuses search on "/"', () => {
    const onTabChange = renderToolbar()
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' })
    expect(onTabChange).toHaveBeenCalledWith('needs_action')
    fireEvent.keyDown(document.body, { key: '/' })
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })
})

describe('OrderCell', () => {
  it('truncates long order numbers visually and keeps the full label available', () => {
    const orderLabel = '#AKEED-TEST-1789293921'
    renderStandalone(
      <OrderCell orderLabel={orderLabel} isTest onOpen={vi.fn()} />,
      'en'
    )

    const orderButton = screen.getByRole('button', {
      name: `Open details for order ${orderLabel}`,
    })
    expect(orderButton.getAttribute('title')).toBe(orderLabel)
    expect(orderButton.className).toContain('max-w-[10ch]')
    expect(screen.getByText('Test')).toBeTruthy()
  })
})

describe('StatusCell', () => {
  it('shows the current status timestamp on the badge', async () => {
    const row = {
      status: 'confirmed',
      confirmed_at: '2026-09-16T07:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Confirmed'))).toBe(
      'Sep 16, 2026, 7:00 AM'
    )
  })

  it('names who confirmed it and when', async () => {
    const row = {
      status: 'confirmed',
      confirmation_source: 'merchant_manual',
      confirmed_at: '2026-09-16T07:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Confirmed'))).toBe(
      'Confirmed manually · Sep 16, 2026, 7:00 AM'
    )
  })

  it.each([
    [
      'customer confirmed',
      {
        status: 'confirmed',
        confirmation_source: 'customer',
        confirmed_at: '2026-09-16T07:00:00Z',
      },
      'Confirmed',
      'Confirmed by the customer · Sep 16, 2026, 7:00 AM',
    ],
    [
      'merchant canceled for no reply',
      {
        status: 'canceled',
        cancellation_source: 'merchant_no_reply',
        canceled_at: '2026-09-16T07:00:00Z',
      },
      'Canceled',
      'Canceled: no reply from the customer · Sep 16, 2026, 7:00 AM',
    ],
    [
      'no reply',
      { status: 'no_reply', no_reply_at: '2026-09-16T07:00:00Z' },
      'No reply',
      'No reply since Sep 16, 2026, 7:00 AM',
    ],
    [
      'change requested',
      {
        status: 'read',
        read_at: '2026-09-15T07:00:00Z',
        change_request: { opened_at: '2026-09-16T07:00:00Z' },
      },
      'Change requested',
      'Change requested · Sep 16, 2026, 7:00 AM',
    ],
  ])('says what happened and when: %s', async (_, fields, badge, title) => {
    renderStandalone(
      <StatusCell row={fields as unknown as VerificationItem} timeZone="UTC" />,
      'en'
    )
    expect(await hintOf(screen.getByText(badge))).toBe(title)
  })

  it('does not show a tooltip when there is nothing to add', async () => {
    const row = { status: 'awaiting_start' } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Awaiting start'))).toBeUndefined()
  })

  it('names an escalated order "No reply", the same word as the Shopify table', () => {
    const row = {
      status: 'no_reply',
      action_reason: 'no_reply_after_follow_up',
      follow_up_sent_at: '2026-09-28T10:00:00Z',
      is_test: false,
    } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(screen.getByText('No reply')).toBeTruthy()
    expect(screen.queryByText('Reminder sent')).toBeNull()
    expect(screen.queryByText('Needs action')).toBeNull()
  })

  it('shows the follow-up timestamp on a sent badge and nothing when unsent', () => {
    const sentRow = {
      status: 'no_reply',
      follow_up_sent_at: '2026-09-28T10:00:00Z',
    } as VerificationItem
    const { unmount } = renderStandalone(
      <FollowUpCell row={sentRow} timeZone="UTC" />,
      'en'
    )

    expect(screen.getByText('Sent').parentElement?.getAttribute('title')).toBe(
      'Sep 28, 2026, 10:00 AM'
    )
    unmount()
    renderStandalone(
      <FollowUpCell
        row={{ ...sentRow, follow_up_sent_at: null }}
        timeZone="UTC"
      />,
      'en'
    )
    expect(screen.queryByText('Sent')).toBeNull()
  })
})

describe('StatusCell scheduling', () => {
  it('names a held-back message "Scheduled" and says when it goes out', async () => {
    const row = {
      status: 'pending',
      scheduled_for: '2026-10-01T06:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Scheduled'))).toBe(
      'Scheduled for Oct 1, 2026, 6:00 AM'
    )
  })

  it('keeps a just-created message "Pending" with nothing to hover', async () => {
    const row = { status: 'pending', scheduled_for: null } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Pending'))).toBeUndefined()
  })

  it('shows the reminder time on an unanswered message', async () => {
    const row = {
      status: 'delivered',
      delivered_at: '2026-09-30T06:00:00Z',
      follow_up_scheduled_for: '2026-09-30T08:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusCell row={row} timeZone="UTC" />, 'en')

    expect(await hintOf(screen.getByText('Awaiting reply'))).toBe(
      'Reminder scheduled for Sep 30, 2026, 8:00 AM'
    )
  })
})

describe('a confirm after Akeed canceled the order', () => {
  const late = {
    status: 'canceled',
    cancellation_source: 'automatic_no_reply',
    action_reason: 'late_reply_after_auto_cancel',
    canceled_at: '2026-10-21T09:00:00Z',
    follow_up_sent_at: '2026-10-20T10:00:00Z',
  } as VerificationItem

  it('wears the amber badge with the explanation in its tooltip', async () => {
    renderStandalone(<StatusCell row={late} timeZone="UTC" />, 'en')

    expect(screen.queryByText('Canceled')).toBeNull()
    expect(await hintOf(screen.getByText('Confirmed after cancel'))).toBe(
      'Canceled automatically on Oct 21, 2026, 9:00 AM. The customer confirmed afterwards — contact them.'
    )
  })

  it('explains itself on the card ahead of the reminder', () => {
    renderStandalone(<StatusNote row={late} timeZone="UTC" />, 'en')

    expect(
      screen.getByText('Customer confirmed after it was canceled')
    ).toBeTruthy()
    expect(screen.queryByText(/Reminder sent/)).toBeNull()
  })
})

describe('StatusNote', () => {
  it('says when the reminder is due while it waits', () => {
    const row = {
      status: 'delivered',
      follow_up_sent_at: null,
      follow_up_scheduled_for: '2026-09-30T08:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusNote row={row} timeZone="UTC" />, 'en')

    expect(
      screen.getByText('Reminder scheduled for Sep 30 · 8:00 AM')
    ).toBeTruthy()
  })

  it('says the reminder went out and when, instead of a bare "Sent"', () => {
    const row = {
      status: 'no_reply',
      follow_up_sent_at: '2026-09-28T10:00:00Z',
    } as VerificationItem
    renderStandalone(<StatusNote row={row} timeZone="UTC" />, 'en')

    const note = screen.getByText('Reminder sent Sep 28 · 10:00 AM')
    expect(note.closest('[title]')?.getAttribute('title')).toBe(
      'Sep 28, 2026, 10:00 AM'
    )
  })

  it('falls back to the status sub-line, and to nothing', () => {
    const manual = {
      status: 'confirmed',
      confirmation_source: 'merchant_manual',
      follow_up_sent_at: null,
    } as VerificationItem
    const { unmount } = renderStandalone(
      <StatusNote row={manual} timeZone="UTC" />,
      'en'
    )
    expect(screen.getByText('Confirmed manually')).toBeTruthy()
    unmount()

    const { container } = renderStandalone(
      <StatusNote
        row={{ status: 'sent', follow_up_sent_at: null } as VerificationItem}
        timeZone="UTC"
      />,
      'en'
    )
    expect(container.textContent).toBe('')
  })
})

describe('ConfirmationsList', () => {
  it('shows name and phone in separate single-line table cells', () => {
    const row = {
      id: 'v-1',
      status: 'confirmed',
      reason: null,
      order_id: 'o-1',
      order_number: '1137',
      is_test: false,
      customer_name: 'Ahmed Zaid',
      customer_phone: '+201148675077',
      total_price: '49.95',
      currency: 'USD',
      last_sent_at: '2026-09-16T06:49:00Z',
      delivered_at: null,
      read_at: null,
      confirmed_at: '2026-09-16T07:00:00Z',
      canceled_at: null,
      expired_at: null,
      no_reply_at: null,
      follow_up_attempts: 0,
      created_at: '2026-09-16T06:49:00Z',
      updated_at: '2026-09-16T06:49:00Z',
      follow_up_sent_at: null,
      optimistic: 'queued',
    } as VerificationItem
    renderStandalone(
      <ConfirmationsList
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={vi.fn()}
        loadedLabel=""
        rows={[row, { ...row, id: 'v-2', customer_name: null }]}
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

    const table = screen.getByRole('table')
    expect(
      within(table).getByRole('columnheader', { name: 'Phone' })
    ).toBeTruthy()
    const tableRows = within(table).getAllByRole('row')
    const namedCells = within(tableRows[1]).getAllByRole('cell')
    const namelessCells = within(tableRows[2]).getAllByRole('cell')
    expect(namedCells[2].textContent).toBe('Ahmed Zaid')
    expect(namedCells[3].textContent).toBe('+20 114 867 5077')
    expect(namelessCells[2].textContent).toBe('No name')
    expect(namelessCells[3].textContent).toBe('+20 114 867 5077')
    expect(namedCells[2].querySelectorAll('p')).toHaveLength(0)
  })

  it('shows message totals in the table and keeps both times on the card', () => {
    const row = {
      id: 'v-1',
      status: 'confirmed',
      reason: null,
      order_id: 'o-1',
      order_number: '1137',
      is_test: false,
      customer_name: 'Ahmed Zaid',
      customer_phone: '+201148675077',
      total_price: '49.95',
      currency: 'USD',
      last_sent_at: '2026-09-16T06:49:00Z',
      confirmed_at: '2026-09-16T07:00:00Z',
      follow_up_attempts: 0,
      created_at: '2026-09-16T06:49:00Z',
      customer_messages: {
        count: 3,
        unread_count: 2,
        latest_received_at: '2026-09-16T07:00:00Z',
      },
      updated_at: '2026-09-16T06:49:00Z',
    } as VerificationItem
    renderStandalone(
      <ConfirmationsList
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={vi.fn()}
        loadedLabel=""
        rows={[row]}
        timeZone="UTC"
        canWrite
        canRetry
        actingId={null}
        handlers={{
          onOpenMessages: vi.fn(),
          onOpenDetails: vi.fn(),
          onRequestConfirm: vi.fn(),
          onRequestCancel: vi.fn(),
          onRetry: vi.fn(),

          onToggleAutoCancel: vi.fn(),
        }}
      />,
      'en'
    )

    const table = screen.getByRole('table')
    const headings = within(table)
      .getAllByRole('columnheader')
      .map((heading) => heading.textContent)
    expect(headings).toEqual([
      'Order',
      'Order time',
      'Customer',
      'Phone',
      'Status',
      'Reminder',
      'Messages',
      'Total',
      'Action',
    ])
    const cells = within(within(table).getAllByRole('row')[1]).getAllByRole(
      'cell'
    )
    expect(cells[1].textContent).toBe('Sep 16 · 6:49 AM')
    expect(cells[1].querySelector('[title]')?.getAttribute('title')).toBe(
      'Sep 16, 2026, 6:49 AM'
    )
    expect(cells[6].textContent).toBe('3')
    expect(
      within(cells[6]).getByRole('button', {
        name: '#1137 · 3 messages · 2 unread',
      }).title
    ).toBe('#1137 · 3 messages · 2 unread')

    const card = screen.getByRole('listitem')
    expect(within(card).getByText('Ordered Sep 16 · 6:49 AM')).toBeTruthy()
    expect(within(card).getByText('Updated Sep 16 · 7:00 AM')).toBeTruthy()
  })

  it('tints the rows waiting on the merchant, in the table and on the card', () => {
    const base = {
      id: 'v-1',
      status: 'confirmed',
      reason: null,
      order_id: 'o-1',
      order_number: '1137',
      is_test: false,
      customer_name: 'Ahmed Zaid',
      customer_phone: '+201148675077',
      total_price: '49.95',
      currency: 'USD',
      last_sent_at: '2026-09-16T06:49:00Z',
      created_at: '2026-09-16T06:49:00Z',
      updated_at: '2026-09-16T06:49:00Z',
      follow_up_attempts: 0,
    } as VerificationItem
    const failed = {
      ...base,
      id: 'v-2',
      status: 'failed',
      action_reason: 'send_failed',
    } as VerificationItem
    renderStandalone(
      <ConfirmationsList
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={vi.fn()}
        loadedLabel=""
        rows={[base, failed]}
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
    const tableRows = within(screen.getByRole('table')).getAllByRole('row')
    expect(tableRows[1].className).not.toContain('bg-ak-warning-soft')
    expect(tableRows[2].className).toContain('bg-ak-warning-soft')
    const cards = screen.getAllByRole('listitem')
    expect(cards[0].className).not.toContain('bg-ak-warning-soft')
    expect(cards[1].className).toContain('bg-ak-warning-soft')
  })
})

describe('NeedsActionCard', () => {
  const needsAction = {
    count: 2,
    items: [
      {
        verification_id: 'v1',
        order_id: 'o1',
        external_order_id: null,
        platform: null,
        order_number: 'EG-2032',
        customer_name: 'أحمد تامر',
        customer_phone: '+201148675077',
        total_price: '751',
        currency: 'EGP',
        created_at: '2026-09-27T09:58:00Z',
        updated_at: '2026-09-28T10:00:00Z',
        reason: {
          type: 'no_reply_after_follow_up',
          since: '2026-09-27T10:00:00Z',
          hours: 26,
          failure_code: null,
        },
        capabilities: [
          { action: 'merchant_manual_confirmation', supported: true },
          { action: 'merchant_no_reply_cancellation', supported: true },
        ],
      },
    ],
  } as DashboardOverview['needs_action']

  it('uses the Arabic dual for two orders and puts the currency after', () => {
    const { container } = renderStandalone(
      <NeedsActionCard
        needsAction={needsAction}
        timeZone="UTC"
        canConfirm
        onRequestConfirm={vi.fn()}
        onRequestCancel={vi.fn()}
        viewAllHref="/ar/verifications"
        handleHref={(id) => `/ar/verifications?tab=change_requested&open=${id}`}
      />
    )
    expect(screen.getByText('طلبان')).toBeTruthy()
    const table = within(screen.getByRole('table'))
    expect(table.getByRole('columnheader', { name: 'الحالة' })).toBeTruthy()
    expect(
      table.getAllByRole('columnheader').map((heading) => heading.textContent)
    ).toEqual([
      'الطلب',
      'وقت الطلب',
      'العميل',
      'الهاتف',
      'الحالة',
      'آخر تحديث',
      'الإجمالي',
      'إجراء',
    ])
    expect(table.getByText(/^27 سبتمبر · 9:58/)).toBeTruthy()
    expect(table.getByText(/^28 سبتمبر · 10:00/)).toBeTruthy()
    // The table's word on the badge, the reason on hover.
    expect(
      table.getByText('لم يرد').closest('[title]')?.getAttribute('title')
    ).toMatch(/^لم يرد منذ/)
    expect(
      table.getByText(`ج.م${String.fromCharCode(0x200e)} 751.00`)
    ).toBeTruthy()
    // In the table every action sits in the menu.
    expect(
      table.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    ).toEqual(['إجراءات أخرى للطلب #EG-2032'])
    expect(table.queryByRole('link', { name: /واتساب/ })).toBeNull()
    expect(container.querySelector('ul')).toBeTruthy()
  })

  it('lists at most three orders, all tinted; "All orders" has the rest', () => {
    const item = needsAction.items[0]
    renderStandalone(
      <NeedsActionCard
        needsAction={{
          count: 5,
          items: [1, 2, 3, 4, 5].map((n) => ({
            ...item,
            verification_id: `v${n}`,
            order_number: `EG-${n}`,
          })),
        }}
        timeZone="UTC"
        canConfirm
        onRequestConfirm={vi.fn()}
        onRequestCancel={vi.fn()}
        viewAllHref="/en/verifications"
        handleHref={(id) => `/en/verifications?tab=change_requested&open=${id}`}
      />,
      'en'
    )
    const bodyRows = within(screen.getByRole('table'))
      .getAllByRole('row')
      .slice(1)
    expect(bodyRows).toHaveLength(3)
    expect(bodyRows[0].className).toContain('bg-ak-warning-soft')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('5 orders')).toBeTruthy()
  })

  it('names the wait without the reminder date in English', () => {
    renderStandalone(
      <NeedsActionCard
        needsAction={needsAction}
        timeZone="UTC"
        canConfirm
        onRequestConfirm={vi.fn()}
        onRequestCancel={vi.fn()}
        viewAllHref="/en/verifications"
        handleHref={(id) => `/en/verifications?tab=change_requested&open=${id}`}
      />,
      'en'
    )
    expect(screen.getByText('2 orders')).toBeTruthy()
    // The phone card puts Confirm and WhatsApp up front, like the list's.
    const card = within(screen.getByRole('listitem'))
    expect(card.getByText('No reply')).toBeTruthy()
    expect(card.getByText(/^No reply since Sep 27/)).toBeTruthy()
    expect(card.getByRole('link', { name: /WhatsApp/ })).toBeTruthy()
    expect(
      screen.queryByText(
        'No reply after the reminder. Message them yourself or confirm on their behalf.'
      )
    ).toBeNull()
    expect(card.getByRole('button', { name: /Confirm order/ })).toBeTruthy()
  })
})

describe('MessageFlowCard', () => {
  const funnel = {
    sent: { count: 23, percent_of_sent: 100 },
    delivered: { count: 23, percent_of_sent: 100 },
    read: { count: 19, percent_of_sent: 82.6 },
    replied: { count: 19, percent_of_sent: 82.6 },
    confirmed: 15,
    customer_canceled: 4,
    no_reply_yet: 4,
  } as DashboardOverview['funnel']

  it('ends the legend with the manual confirmations', () => {
    renderStandalone(
      <MessageFlowCard funnel={funnel} manualConfirmed={2} />,
      'en'
    )
    const legend = screen.getByRole('list', { name: 'Replies by outcome' })
    expect(within(legend).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('2 more confirmed manually')).toBeTruthy()
  })

  it('leaves the note out when nothing was confirmed by hand', () => {
    renderStandalone(
      <MessageFlowCard funnel={funnel} manualConfirmed={0} />,
      'en'
    )
    expect(screen.queryByText(/confirmed manually/)).toBeNull()
  })
})

describe('StatusBadge', () => {
  it('always pairs the word with an icon', () => {
    renderStandalone(<StatusBadge kind="canceled">Canceled</StatusBadge>, 'en')
    const badge = screen.getByText('Canceled').parentElement!
    expect(badge.querySelector('svg')).toBeTruthy()
  })
})
