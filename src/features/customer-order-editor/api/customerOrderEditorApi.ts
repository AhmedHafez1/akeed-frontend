import { createApiError, parseJsonResponse } from '@/shared/lib/http'

export interface OrderEditMoney {
  amount: string
  currencyCode: string
}

export interface CustomerEditableOrder {
  number: string
  revision: string
  productEdits?: boolean
  lines: {
    id: string
    title: string
    variantTitle: string
    quantity: number
    removable?: boolean
    /** Size, age and color of the current variant, with the values on offer. */
    attributes?: { name: string; value: string; values: string[] }[]
    options: {
      id: string
      title: string
      available: boolean
      attributes?: { name: string; value: string }[]
    }[]
  }[]
  total: OrderEditMoney
}

export interface OrderEditSubmission {
  submissionId: string
  revision: string
  variants: { lineId: string; variantId: string }[]
}

export interface ProductOrderEditDraft extends Omit<
  OrderEditSubmission,
  'submissionId'
> {
  removals: string[]
  additions: { variantId: string; quantity: number }[]
}

export interface ProductOrderEditSubmission extends ProductOrderEditDraft {
  submissionId: string
  reviewToken: string
}

export interface OrderEditReview {
  originalTotal: OrderEditMoney
  updatedTotal: OrderEditMoney
  difference: OrderEditMoney
  reviewToken: string
}

export interface OrderEditCatalogItem {
  variantId: string
  title: string
  variantTitle: string
}

export interface OrderEditCatalogPage {
  items: OrderEditCatalogItem[]
  nextCursor: string | null
}

export interface OrderEditResult {
  state: 'pending' | 'confirmed' | 'failed' | 'canceled'
  code?: string
  review?: OrderEditReview
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

function request<T>(
  token: string,
  action?: string,
  body?: unknown,
  signal?: AbortSignal,
  method = action ? 'POST' : 'GET'
) {
  return fetch(
    `${apiUrl}/api/customer-order-edit${action ? `/${action}` : ''}`,
    {
      method,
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
  catalog: (
    token: string,
    search: string,
    after?: string,
    signal?: AbortSignal
  ) => {
    const query = new URLSearchParams({ search })
    if (after) query.set('after', after)
    return request<OrderEditCatalogPage>(
      token,
      `catalog?${query}`,
      undefined,
      signal,
      'GET'
    )
  },
  review: (token: string, draft: ProductOrderEditDraft) =>
    request<OrderEditReview>(token, 'review', draft),
  confirm: (token: string, submission: ProductOrderEditSubmission) =>
    request<OrderEditResult>(token, 'confirm', submission),
  status: (token: string, submissionId: string, signal?: AbortSignal) =>
    request<OrderEditResult>(token, 'status', { submissionId }, signal),
  cancel: (token: string) => request<OrderEditResult>(token, 'cancel'),
}
