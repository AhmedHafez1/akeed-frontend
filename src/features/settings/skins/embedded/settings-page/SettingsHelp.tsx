'use client'

import type { ReactNode } from 'react'
import { Icon } from '@shopify/polaris'
import { InfoIcon } from '@shopify/polaris-icons'
import { PolarisHint } from '@/shared/ui/polaris-hint'

/** The embedded ⓘ: 24px, subdued, help on hover, focus or tap. */
export function SettingsHelp({
  label,
  content,
  rich = false,
}: {
  label: string
  content: ReactNode
  rich?: boolean
}) {
  return (
    <PolarisHint
      label={label}
      content={content}
      rich={rich}
      activatorClassName="size-6 justify-center rounded-sm p-0.5 hover:bg-(--p-color-bg-surface-hover)"
    >
      <Icon source={InfoIcon} tone="subdued" />
    </PolarisHint>
  )
}
