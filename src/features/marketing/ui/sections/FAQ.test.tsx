import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { faqs } from '@/features/marketing/config/site'
import { renderMarketing } from '@/features/marketing/ui/marketingTestUtils'
import { AKEED_WHATSAPP_PHONE_NUMBER } from '@/shared/lib/whatsapp'
import ar from '../../../../../public/messages/ar.json'
import en from '../../../../../public/messages/en.json'
import FAQ from './FAQ'

const copy = en.faq
const text = () => document.body.textContent ?? ''
const question = (key: (typeof faqs)[number]['key']) =>
  screen.getByRole('button', {
    name: (copy[key as keyof typeof copy] as { question: string }).question,
  })

describe('FAQ', () => {
  afterEach(() => {
    delete window.gtag
  })

  it('starts closed and opens one question at a time', () => {
    renderMarketing(<FAQ />, 'en')
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(faqs.length)
    for (const button of buttons)
      expect(button.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(question('setup_time'))
    expect(question('setup_time').getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(question('payment'))
    expect(question('setup_time').getAttribute('aria-expanded')).toBe('false')
    expect(question('payment').getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(question('payment'))
    expect(question('payment').getAttribute('aria-expanded')).toBe('false')
  })

  it('quotes prices from the pricing configuration', () => {
    renderMarketing(<FAQ />, 'en')

    fireEvent.click(question('credit_usage'))
    expect(text()).toContain("EGP 1 from Akeed's number")
    expect(text()).toContain('EGP 0.5 from your own number')
    expect(text()).toContain('Meta charges apply separately')

    fireEvent.click(question('payment'))
    expect(text()).toContain('from EGP 100.')
  })

  it('keeps the full FAQ page and WhatsApp support within reach', () => {
    renderMarketing(<FAQ />, 'en')

    expect(
      screen.getByRole('link', { name: copy.view_all }).getAttribute('href')
    ).toBe('/en/docs/general-faq')
    const support = screen.getByRole('link', { name: copy.support_cta })
    expect(support.getAttribute('href')).toContain(
      `https://wa.me/${AKEED_WHATSAPP_PHONE_NUMBER}?text=`
    )
    expect(support.getAttribute('target')).toBe('_blank')
  })

  it('shows no Shopify free allowance', () => {
    renderMarketing(<FAQ />, 'en')

    for (const { key } of faqs) {
      fireEvent.click(question(key))
      expect(text()).not.toMatch(/\b(40|50|100) free/)
    }
  })

  it('renders in Arabic with the same questions', () => {
    renderMarketing(<FAQ />, 'ar')

    expect(screen.getByText(ar.faq.main_title)).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: ar.faq.credit_usage.question })
    )
    expect(text()).toContain('1 ج.م من رقم أكيد')
  })

  it('reports each opened question once, and both links', () => {
    const gtag = vi.fn()
    window.gtag = gtag
    renderMarketing(<FAQ />, 'en')

    fireEvent.click(question('setup_time'))
    fireEvent.click(question('setup_time'))
    fireEvent.click(question('setup_time'))
    fireEvent.click(screen.getByRole('link', { name: copy.view_all }))
    fireEvent.click(screen.getByRole('link', { name: copy.support_cta }))

    expect(gtag.mock.calls).toEqual([
      ['event', 'faq_question_expanded', { question: 'setup_time' }],
      ['event', 'faq_full_page_clicked', {}],
      ['event', 'faq_support_clicked', {}],
    ])
  })
})
