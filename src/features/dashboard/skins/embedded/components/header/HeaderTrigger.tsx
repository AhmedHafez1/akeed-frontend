'use client'

import type { CSSProperties, ReactNode, Ref } from 'react'
import { Icon, Spinner } from '@shopify/polaris'
import type { IconSource } from '@shopify/polaris'
import { ChevronDownIcon } from '@shopify/polaris-icons'
import { HEADER_TRIGGER_ATTRIBUTE } from './HeaderPanel'

export type HeaderTriggerTone = 'neutral' | 'warning' | 'critical' | 'magic'

const TONES: Record<HeaderTriggerTone, CSSProperties> = {
  neutral: {
    background: 'var(--p-color-bg-surface)',
    borderColor: 'var(--p-color-border)',
    color: 'var(--p-color-text)',
  },
  warning: {
    background: 'var(--p-color-bg-surface-warning)',
    borderColor: 'var(--p-color-border-caution)',
    color: 'var(--p-color-text-caution)',
  },
  critical: {
    background: 'var(--p-color-bg-surface-critical)',
    borderColor: 'var(--p-color-border-critical)',
    color: 'var(--p-color-text-critical)',
  },
  magic: {
    background: 'var(--p-color-bg-surface-magic)',
    borderColor: 'var(--p-color-border-magic)',
    color: 'var(--p-color-text-magic)',
  },
}

// The badge follows the button's tone; only the tips badge (magic) pulses.
const BADGES: Record<HeaderTriggerTone, CSSProperties> = {
  neutral: {
    background: 'var(--p-color-bg-fill-secondary)',
    color: 'var(--p-color-text)',
  },
  warning: {
    background: 'var(--p-color-bg-fill-caution)',
    color: 'var(--p-color-text-caution-on-bg-fill)',
  },
  critical: {
    background: 'var(--p-color-bg-fill-critical)',
    color: 'var(--p-color-text-critical-on-bg-fill)',
  },
  magic: {
    background: 'var(--p-color-bg-fill-magic)',
    color: 'var(--p-color-text-magic-on-bg-fill)',
  },
}

interface HeaderTriggerProps {
  ref?: Ref<HTMLButtonElement>
  icon: IconSource
  label: ReactNode
  expanded: boolean
  controls: string
  tone?: HeaderTriggerTone
  loading?: boolean
  /** On a phone only the icon and badge show; screen readers still hear the label. */
  compactLabel?: boolean
  /** A short count beside the label; `accessibilityLabel` must say it too. */
  badge?: string
  accessibilityLabel?: string
  onClick: () => void
}

/**
 * A labelled header button that opens a panel. The label carries the state
 * (the count), so the tone is never the only signal. The tips badge pulses
 * a few times when it appears, then stays still.
 */
export function HeaderTrigger({
  ref,
  icon,
  label,
  expanded,
  controls,
  tone = 'neutral',
  loading,
  compactLabel,
  badge,
  accessibilityLabel,
  onClick,
}: HeaderTriggerProps) {
  return (
    <button
      ref={ref}
      type="button"
      {...{ [HEADER_TRIGGER_ATTRIBUTE]: '' }}
      aria-label={accessibilityLabel}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={expanded ? controls : undefined}
      aria-busy={loading || undefined}
      onClick={onClick}
      className="inline-flex h-9 max-w-full shrink-0 cursor-pointer items-center gap-2 border text-start text-(length:--p-font-size-325) leading-(--p-font-line-height-500) whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1"
      style={{
        ...TONES[tone],
        borderRadius: 'var(--p-border-radius-200)',
        borderWidth: 'var(--p-border-width-025)',
        // 36px like the messages button and the period select beside it.
        padding: '0 var(--p-space-300)',
        fontWeight: 'var(--p-font-weight-medium)',
        outlineColor: 'var(--p-color-border-focus)',
      }}
    >
      <span
        className="shrink-0"
        aria-hidden="true"
        style={
          tone === 'magic' ? { color: 'var(--p-color-icon-magic)' } : undefined
        }
      >
        {loading ? (
          <Spinner size="small" />
        ) : (
          <Icon source={icon} tone="inherit" />
        )}
      </span>
      <span className={compactLabel ? 'min-w-0 max-md:sr-only' : 'min-w-0'}>
        {label}
      </span>
      {badge && (
        <span
          aria-hidden="true"
          className={`shrink-0 tabular-nums ${tone === 'magic' ? 'motion-safe:animate-pulse motion-safe:[animation-iteration-count:3]' : ''}`}
          style={{
            ...BADGES[tone],
            borderRadius: 'var(--p-border-radius-full)',
            padding: '0 var(--p-space-150)',
            fontWeight: 'var(--p-font-weight-semibold)',
          }}
        >
          {badge}
        </span>
      )}
      <span
        // The arrow gives way on a phone so the header row fits.
        className={`shrink-0 transition-transform duration-[120ms] motion-reduce:transition-none max-md:hidden ${expanded ? 'rotate-180' : ''}`}
        aria-hidden="true"
      >
        <Icon source={ChevronDownIcon} tone="inherit" />
      </span>
    </button>
  )
}
