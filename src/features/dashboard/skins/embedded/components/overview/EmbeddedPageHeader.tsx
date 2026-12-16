import type { ReactNode } from 'react'
import { Select, Text, useBreakpoints } from '@shopify/polaris'
import { HEADER_ACTIONS_ATTRIBUTE } from '../../../../domain/useAnchoredPanel'
import type { DateRangeFilterOption } from '../../../../domain/dashboard.types'
import type { DashboardStatsDateRange } from '../../../../model/dashboard.model'

interface EmbeddedPageHeaderProps {
  /** The page name, or the main tabs standing in for it. */
  title: ReactNode
  titleMetadata?: ReactNode
  /** A line of text, or richer content such as the settings status line. */
  subtitle?: ReactNode
  /** Header tools shown before the period select, such as tips and usage. */
  actions?: ReactNode
  /** Without a period (the first-run placeholder), no select is shown. */
  periodControl?: {
    label: string
    value: DashboardStatsDateRange
    options: ReadonlyArray<DateRangeFilterOption>
    onChange: (period: DashboardStatsDateRange) => void
  }
}

/**
 * The main tabs at the start and the header tools with the labelled period
 * select at the end, in one row over a full-width light gray track that the
 * open tab's green underline sits on; the subtitle goes under it. Logical
 * flex order, so the two sides swap by themselves in RTL. Below lg the tools
 * move under the tabs (the track stays under the tabs) and keep one row, the
 * period select taking what is left.
 */
export function EmbeddedPageHeader({
  title,
  titleMetadata,
  subtitle,
  actions,
  periodControl,
}: EmbeddedPageHeaderProps) {
  const { mdUp } = useBreakpoints({ defaults: { mdUp: true } })
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:shadow-[inset_0_-1px_0_var(--p-color-border)]">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-2 max-lg:shadow-[inset_0_-1px_0_var(--p-color-border)]">
          {typeof title === 'string' ? (
            <Text as="h1" variant="headingXl">
              {title}
            </Text>
          ) : (
            title
          )}
          {titleMetadata}
        </div>
        {(actions || periodControl) && (
          <div
            {...{ [HEADER_ACTIONS_ATTRIBUTE]: '' }}
            className="flex min-w-0 items-center gap-2 lg:justify-end lg:pb-2"
          >
            {actions}
            {periodControl && (
              // A pointer press hides the focus ring (see globals.css); a key
              // brings it back, so keyboard focus stays visible.
              <div
                className="akeed-period-select min-w-0 flex-1 md:min-w-48 md:flex-none"
                onPointerDown={(event) => {
                  event.currentTarget.dataset.pointerFocus = ''
                }}
                onKeyDown={(event) => {
                  delete event.currentTarget.dataset.pointerFocus
                }}
                onBlur={(event) => {
                  delete event.currentTarget.dataset.pointerFocus
                }}
              >
                <Select
                  label={periodControl.label}
                  // On a phone the label gives way so the select fits in
                  // the row beside the buttons; screen readers still hear it.
                  labelInline={mdUp}
                  labelHidden={!mdUp}
                  options={periodControl.options.map((option) => ({
                    label: option.label,
                    value: option.id,
                  }))}
                  value={periodControl.value}
                  onChange={(value) =>
                    periodControl.onChange(value as DashboardStatsDateRange)
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>
      {typeof subtitle === 'string' ? (
        <Text as="p" variant="bodyMd" tone="subdued">
          {subtitle}
        </Text>
      ) : (
        subtitle
      )}
    </div>
  )
}
