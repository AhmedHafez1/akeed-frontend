import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, expect, it, vi } from 'vitest'
import messages from '../../../../../public/messages/en.json'
import {
  previewExistingEasyOrders,
  sendExistingEasyOrders,
  type ExistingEasyOrdersPreview,
} from '../../api/existingEasyOrdersApi'
import {
  ExistingEasyOrdersAction,
  ExistingEasyOrdersDialog,
} from './ExistingEasyOrdersAction'

vi.mock('../../api/existingEasyOrdersApi', () => ({
  previewExistingEasyOrders: vi.fn(),
  sendExistingEasyOrders: vi.fn(),
}))

const order: ExistingEasyOrdersPreview = {
  number: '10482',
  externalOrderId: 'e149a776-c125-46ba-ba26-9fb0c0f5139d',
  sourceStatus: 'pending',
  paymentMethod: 'cod',
  customerName: 'Salma Hassan',
  phoneLastFour: '8124',
  total: '540.00',
  currency: 'EGP',
  canSend: true,
  existing: null,
}

beforeEach(() => vi.resetAllMocks())

function openAndPreview() {
  const queryClient = new QueryClient()
  const screenWithTrigger = (firstRun: boolean) => (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <ExistingEasyOrdersDialog>
          <div key={String(firstRun)}>
            <ExistingEasyOrdersAction variant={firstRun ? 'tile' : 'topbar'} />
          </div>
        </ExistingEasyOrdersDialog>
      </NextIntlClientProvider>
    </QueryClientProvider>
  )
  const { rerender } = render(screenWithTrigger(true))
  fireEvent.click(screen.getByRole('button', { name: 'Verify Existing Order' }))
  fireEvent.change(screen.getByLabelText('EasyOrders order number'), {
    target: { value: '١٠٤٨٢' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
  return () => rerender(screenWithTrigger(false))
}

it('previews without sending, then shows the status returned by a competing webhook', async () => {
  vi.mocked(previewExistingEasyOrders).mockResolvedValue(order)
  vi.mocked(sendExistingEasyOrders).mockResolvedValue({
    status: 'existing',
    orderId: 'akeed-order',
    verificationStatus: 'sent',
  })
  const showRegularDashboard = openAndPreview()
  const send = await screen.findByRole('button', { name: 'Send confirmation' })
  showRegularDashboard()
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(previewExistingEasyOrders).toHaveBeenCalledWith('10482')
  expect(sendExistingEasyOrders).not.toHaveBeenCalled()
  fireEvent.click(send)
  fireEvent.click(send)
  await screen.findByText('Akeed verification · Sent')
  expect(sendExistingEasyOrders).toHaveBeenCalledExactlyOnceWith(
    order.externalOrderId
  )
  expect(screen.queryByRole('button', { name: 'Send confirmation' })).toBeNull()
})

it('keeps the preview visible for an ineligible order and offers no Send action', async () => {
  vi.mocked(previewExistingEasyOrders).mockResolvedValue({
    ...order,
    sourceStatus: 'delivered',
    canSend: false,
  })
  openAndPreview()
  await screen.findByText('Only pending cash-on-delivery orders can be sent.')
  expect(screen.getByText('Salma Hassan')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Send confirmation' })).toBeNull()
})
