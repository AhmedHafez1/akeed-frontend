'use client'

import { useStandaloneShell } from '@/shared/layout/StandaloneShellContext'
import {
  DashboardStandaloneSkin,
  useStandaloneDashboardUrlState,
} from '@/features/dashboard'
import { SendTestToPhoneAction } from '@/features/onboarding'

/** The standalone dashboard, loaded only in standalone mode. */
export function StandaloneDashboardContent() {
  const { period, periodOptions, onPeriodChange, confirmationsHref } =
    useStandaloneDashboardUrlState()
  const { identity } = useStandaloneShell()
  const firstName = identity.fullName?.split(/\s+/)[0] ?? null
  return (
    <DashboardStandaloneSkin
      period={period}
      periodOptions={periodOptions}
      onPeriodChange={onPeriodChange}
      confirmationsHref={confirmationsHref}
      firstName={firstName}
      phoneTestAction={<SendTestToPhoneAction />}
    />
  )
}
