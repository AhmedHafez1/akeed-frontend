import { fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../../public/messages/en.json'
import ar from '../../../../public/messages/ar.json'
import type { CustomerEditableOrder } from '../api/customerOrderEditorApi'
import { useCustomerOrderEditor } from '../model/useCustomerOrderEditor'
import { CustomerOrderEditor } from './CustomerOrderEditor'

vi.mock('../model/useCustomerOrderEditor', () => ({
  useCustomerOrderEditor: vi.fn(),
}))

const mockedEditor = vi.mocked(useCustomerOrderEditor)

const line = (options: CustomerEditableOrder['lines'][number]['options']) => ({
  id: 'gid://shopify/LineItem/1',
  title: 'Kids Hoodie',
  variantTitle: '4-8 Years',
  quantity: 1,
  options,
})

function renderEditor(
  lines: CustomerEditableOrder['lines'],
  locale: 'en' | 'ar' = 'en'
) {
  mockedEditor.mockReturnValue({
    state: 'ready',
    order: {
      number: '#1001',
      revision: 'r1',
      lines,
      total: { amount: '849.00', currencyCode: 'EGP' },
    },
    variants: {},
    remainingLines: lines,
    removals: [],
    additions: [],
    emptyDraft: false,
    review: null,
    catalog: { items: [], nextCursor: null },
    catalogState: 'idle',
    issue: null,
    operation: 'idle',
    pending: false,
    selectVariant: vi.fn(),
    removeLine: vi.fn(),
    undoRemoval: vi.fn(),
    addProduct: vi.fn(),
    removeAddition: vi.fn(),
    keepEditing: vi.fn(),
    searchCatalog: vi.fn(),
    reviewDraft: vi.fn(),
    reload: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
  })
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'en' ? en : ar}
      timeZone="UTC"
    >
      <CustomerOrderEditor />
    </NextIntlClientProvider>
  )
}

describe('CustomerOrderEditor', () => {
  beforeEach(() => mockedEditor.mockReset())

  it('explains when no other size or color exists and offers a plain confirmation', () => {
    renderEditor([line([])])
    expect(screen.getByText(en.customerOrderEditor.noAlternatives)).toBeTruthy()
    expect(
      screen.getByRole('button', { name: en.customerOrderEditor.confirmOrder })
    ).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.getByText('4-8 Years')).toBeTruthy()
  })

  it('shows the selector and disables sold-out options', () => {
    renderEditor([
      line([
        { id: 'v2', title: '9-12 Years', available: true },
        { id: 'v3', title: '12-14 Years', available: false },
      ]),
    ])
    expect(screen.queryByText(en.customerOrderEditor.noAlternatives)).toBeNull()
    expect(
      screen.getByRole('button', { name: en.customerOrderEditor.save })
    ).toBeTruthy()
    const option = (name: string) =>
      screen.getByRole('option', { name }) as HTMLOptionElement
    expect(option('9-12 Years').disabled).toBe(false)
    expect(option('12-14 Years (out of stock)').disabled).toBe(true)
  })

  it('keeps the note only when no line on the order can change', () => {
    renderEditor(
      [
        line([]),
        { ...line([{ id: 'v2', title: 'L', available: true }]), id: 'l2' },
      ],
      'ar'
    )
    expect(screen.queryByText(ar.customerOrderEditor.noAlternatives)).toBeNull()
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
  })

  it('shows one menu per varying attribute and switches the other when needed', () => {
    const pair = (size: string, color: string) => [
      { name: 'Size', value: size },
      { name: 'Color', value: color },
    ]
    renderEditor([
      {
        ...line([
          {
            id: 'm-sand',
            title: 'M / Sand',
            available: true,
            attributes: pair('M', 'Sand'),
          },
          {
            id: 'l-sand',
            title: 'L / Sand',
            available: true,
            attributes: pair('L', 'Sand'),
          },
          {
            id: 'xl-olive',
            title: 'XL / Olive',
            available: false,
            attributes: pair('XL', 'Olive'),
          },
        ]),
        attributes: [
          { name: 'Size', value: 'M', values: ['M', 'L', 'XL'] },
          { name: 'Color', value: 'Olive', values: ['Olive', 'Sand'] },
        ],
      },
    ])
    const size = screen.getByRole('combobox', {
      name: 'Size for Kids Hoodie',
    }) as HTMLSelectElement
    const color = screen.getByRole('combobox', {
      name: 'Color for Kids Hoodie',
    }) as HTMLSelectElement
    expect(size.value).toBe('M')
    expect(color.value).toBe('Olive')
    expect(
      (
        screen.getByRole('option', {
          name: 'XL (out of stock)',
        }) as HTMLOptionElement
      ).disabled
    ).toBe(true)
    fireEvent.change(size, { target: { value: 'L' } })
    const { selectVariant } = mockedEditor.mock.results[0].value
    expect(selectVariant).toHaveBeenCalledWith(
      'gid://shopify/LineItem/1',
      'l-sand'
    )
    expect(screen.getByRole('status').textContent).toBe(
      'Color changed to Sand.'
    )
  })

  it('hides an attribute that does not vary', () => {
    renderEditor([
      {
        ...line([
          {
            id: 'v2',
            title: '9-12 Years / Blue',
            available: true,
            attributes: [
              { name: 'Age', value: '9-12 Years' },
              { name: 'Color', value: 'Blue' },
            ],
          },
        ]),
        attributes: [
          {
            name: 'Age',
            value: '4-8 Years',
            values: ['4-8 Years', '9-12 Years'],
          },
          { name: 'Color', value: 'Blue', values: ['Blue'] },
        ],
      },
    ])
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
    expect(
      screen.getByRole('combobox', { name: 'Age for Kids Hoodie' })
    ).toBeTruthy()
  })
})
