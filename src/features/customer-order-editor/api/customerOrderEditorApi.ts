import { createApiError, parseJsonResponse } from '@/shared/lib/http'

export interface CustomerEditableOrder {
  number: string
  revision: string
  lines: {
    id: string
    title: string
    variantTitle: string
    quantity: number
    options: { id: string; title: string; available: boolean }[]
  }[]
  total: { amount: string; currencyCode: string }
}

export interface OrderEditSubmission {
  submissionId: string
  revision: string
  variants: { lineId: string; variantId: string }[]
}

export interface OrderEditResult {
  state: 'pending' | 'confirmed' | 'failed' | 'canceled'
  code?: string
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

function request<T>(
  token: string,
  action?: string,
  body?: unknown,
  signal?: AbortSignal
) {
  return fetch(
    `${apiUrl}/api/customer-order-edit${action ? `/${action}` : ''}`,
    {
      method: action ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal,
    }
  ).then(async (response) => {
    if (!response.ok) throw await createApiError(response)
    return parseJsonResponse<T>(response)
  })
}

export const customerOrderEditorApi = {
  load: (token: string, signal?: AbortSignal) =>
    request<CustomerEditableOrder>(token, undefined, undefined, signal),
  submit: (token: string, submission: OrderEditSubmission) =>
    request<OrderEditResult>(token, 'submit', submission),
  status: (token: string, submissionId: string, signal?: AbortSignal) =>
    request<OrderEditResult>(token, 'status', { submissionId }, signal),
  cancel: (token: string) => request<OrderEditResult>(token, 'cancel'),
}
