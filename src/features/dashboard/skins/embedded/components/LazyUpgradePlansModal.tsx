'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import type { UpgradePlansModal as UpgradePlansModalType } from '@/features/billing'
import { useLazyMount } from '@/shared/hooks/useLazyMount'

/** The plan picker's code, fetched when it first opens or the page is idle. */
export const loadPlansModal = () =>
  import('@/features/billing/ui/embedded/UpgradePlansModal')

const UpgradePlansModal = dynamic(() =>
  loadPlansModal().then((mod) => mod.UpgradePlansModal)
)

/** The plan picker, mounted the first time it opens. */
export function LazyUpgradePlansModal(
  props: ComponentProps<typeof UpgradePlansModalType>
) {
  const mounted = useLazyMount(props.open)
  return mounted ? <UpgradePlansModal {...props} /> : null
}
