import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'

const state = vi.hoisted(() => ({
  isEmbedded: false,
  pathname: '/ar/dashboard',
}))

vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }))
vi.mock('@/shared/hooks/useAkeedMode', () => ({
  useAkeedMode: () => ({ isEmbedded: state.isEmbedded }),
}))
vi.mock('@/shared/hooks/useStartupPerformance', () => ({
  useStartupPerformance: vi.fn(),
}))
vi.mock('@/shared/query/QueryProvider', () => ({
  QueryProvider: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('./EmbeddedLayout', () => ({
  EmbeddedLayout: ({ children }: { children: ReactNode }) => (
    <div data-testid="embedded-layout">{children}</div>
  ),
}))
vi.mock('./StandaloneLayout', () => ({
  StandaloneLayout: ({ children }: { children: ReactNode }) => (
    <div data-testid="standalone-layout">{children}</div>
  ),
}))

describe('AppLayout', () => {
  beforeEach(() => {
    state.pathname = '/ar/dashboard'
  })

  it('renders the embedded layout in a Shopify frame', async () => {
    state.isEmbedded = true
    render(<AppLayout>page</AppLayout>)
    expect((await screen.findByTestId('embedded-layout')).textContent).toBe(
      'page'
    )
    expect(screen.queryByTestId('standalone-layout')).toBeNull()
  })

  it('renders the standalone layout outside Shopify', async () => {
    state.isEmbedded = false
    render(<AppLayout>page</AppLayout>)
    expect((await screen.findByTestId('standalone-layout')).textContent).toBe(
      'page'
    )
    expect(screen.queryByTestId('embedded-layout')).toBeNull()
  })

  it('keeps the WhatsApp connect page standalone inside Shopify', async () => {
    state.isEmbedded = true
    state.pathname = '/ar/whatsapp/connect'
    render(<AppLayout>connect</AppLayout>)
    expect((await screen.findByTestId('standalone-layout')).textContent).toBe(
      'connect'
    )
  })
})
