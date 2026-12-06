import { api } from '@/shared/lib/auth'

interface Verification {
  orderId: string
  verificationStatus: string
}

export interface ExistingEasyOrdersPreview {
  externalOrderId: string
  number: string
  sourceStatus: string
  paymentMethod: string
  customerName: string
  phoneLastFour: string | null
  currency: string | null
  total: string | null
  canSend: boolean
  existing: Verification | null
}

export type ExistingEasyOrdersSend =
  | ({ status: 'accepted' | 'existing' } & Verification)
  | { status: 'ineligible'; sourceStatus: string }
  | { status: 'unavailable' }

const base = '/api/easyorders/existing-orders'

export function previewExistingEasyOrders(number: string) {
  return api.get<ExistingEasyOrdersPreview>(
    `${base}/${encodeURIComponent(number)}`
  )
}

export function sendExistingEasyOrders(externalOrderId: string) {
  return api.post<ExistingEasyOrdersSend>(
    `${base}/${encodeURIComponent(externalOrderId)}/send`,
    {}
  )
}
