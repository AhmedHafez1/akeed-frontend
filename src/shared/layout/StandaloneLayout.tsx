'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  isAuthRoute,
  isPublicRoute,
  isWhatsappConnectRoute,
} from '@/shared/lib/locale'
import {
  ExistingEasyOrdersDialog,
  ManualOrderReconciler,
} from '@/features/orders'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  StandaloneToaster,
} from '@/shared/ui'
import { ThemeToggle } from '@/shared/theme'
import { Footer } from './Footer'
import { LocaleToggle } from './LocaleToggle'
import { Header } from './Header'
import { AuthGuard } from '../auth/AuthGuard'
import { AuthLayout } from './AuthLayout'
import { StandaloneOnboardingShell } from './StandaloneOnboardingShell'
import { StandaloneShellProvider } from './StandaloneShellContext'
import { StandaloneSidebar } from './StandaloneSidebar'
import { StandaloneTopBar } from './StandaloneTopBar'
import {
  StandaloneOnboardingShellSkeleton,
  StandalonePageSkeleton,
} from './skeletons'

interface StandaloneLayoutProps {
  children: ReactNode
}

/**
 * Standalone Mode Layout - Custom SaaS UI
 *
 * Three-way branch:
 *  1. Auth routes (login, signup, forgot-password, reset-password) → AuthLayout
 *  2. Public routes (landing, terms, privacy, support) → marketing Header, no auth guard
 *  3. Protected routes (dashboard, etc.) → standalone sidebar shell + AuthGuard
 */
export function StandaloneLayout({ children }: StandaloneLayoutProps) {
  const pathname = usePathname()
  const t = useTranslations('appHeader')
  const [isNavigationOpen, setIsNavigationOpen] = useState(false)
  const publicPath = pathname
    ? `/${pathname.split('/').slice(2).join('/')}`
    : ''
  const isAdminRoute =
    publicPath === '/admin' || publicPath.startsWith('/admin/')
  const isOnboardingRoute =
    publicPath === '/onboarding' || publicPath.startsWith('/onboarding/')

  // The WhatsApp connect page: authenticated by its one-time ticket, not by
  // a session, so it must not meet the login guard.
  if (isWhatsappConnectRoute(pathname)) {
    return (
      <>
        {children}
        <StandaloneToaster />
      </>
    )
  }

  // 1. Auth routes — minimal auth page shell
  if (isAuthRoute(pathname)) {
    return <AuthLayout>{children}</AuthLayout>
  }

  // 2. Public marketing routes — no auth required
  if (isPublicRoute(pathname)) {
    return (
      <div className="bg-card flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer
          className={
            publicPath === '/'
              ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0'
              : undefined
          }
        />
        <StandaloneToaster />
      </div>
    )
  }

  if (isAdminRoute) {
    return <AuthGuard requireOrganization={false}>{children}</AuthGuard>
  }

  // 3. Standalone setup — focused shell without the product navigation.
  // AuthGuard still runs organization preparation and its own
  // pending/completed redirects, so route access is unchanged.
  if (isOnboardingRoute) {
    return (
      <AuthGuard loadingFallback={<StandaloneOnboardingShellSkeleton />}>
        <StandaloneOnboardingShell>{children}</StandaloneOnboardingShell>
        <StandaloneToaster />
      </AuthGuard>
    )
  }

  // 4. Protected routes — auth required
  return (
    <AuthGuard
      loadingFallback={
        <StandalonePageSkeleton variant="dashboard" includeShell />
      }
    >
      <StandaloneShellProvider>
        <div className="akeed-app-canvas text-foreground flex min-h-screen">
          <StandaloneSidebar className="sticky top-0 hidden h-screen lg:flex" />
          <ExistingEasyOrdersDialog>
            <div className="flex min-w-0 flex-1 flex-col">
              <StandaloneTopBar
                onOpenNavigation={() => setIsNavigationOpen(true)}
              />
              <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
              <StandaloneToaster />
              <ManualOrderReconciler />
            </div>
          </ExistingEasyOrdersDialog>

          <Dialog open={isNavigationOpen} onOpenChange={setIsNavigationOpen}>
            <DialogContent
              closeLabel={t('closeNavigation')}
              className="!inset-y-0 [inset-inline-start:0] [inset-inline-end:auto] !top-0 !left-auto block !h-dvh !w-[min(88vw,320px)] !max-w-none !translate-x-0 !translate-y-0 !rounded-none !border-0 !p-0"
            >
              <DialogTitle className="sr-only">
                {t('primaryNavigation')}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t('navigationDescription')}
              </DialogDescription>
              <StandaloneSidebar
                className="w-full"
                onNavigate={() => setIsNavigationOpen(false)}
                preferences={
                  <div className="flex items-center gap-2 px-1 sm:hidden">
                    <ThemeToggle />
                    <LocaleToggle className="h-11 flex-1" />
                  </div>
                }
              />
            </DialogContent>
          </Dialog>
        </div>
      </StandaloneShellProvider>
    </AuthGuard>
  )
}
