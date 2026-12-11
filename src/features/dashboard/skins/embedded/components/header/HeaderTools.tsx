'use client'

import { useId, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useBreakpoints } from '@shopify/polaris'
import { GaugeIcon, LightbulbIcon } from '@shopify/polaris-icons'
import type { TipCardView } from '@/features/tips'
import { useIdlePreload } from '@/shared/hooks/useLazyMount'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import type { useHeaderPanels } from '../../../../domain/useHeaderPanels'
import { formatCount } from '../../../../lib/orderDisplay'
import type { MessageUsageView } from '../../../../model/messageUsage.model'
import { HeaderPanel } from './HeaderPanel'
import { HeaderTrigger, type HeaderTriggerTone } from './HeaderTrigger'

// The panels load when first opened; their code is fetched once the page is
// idle, so opening one does not wait.
const loadTipsPanel = () => import('./TipsPanel')
const loadUsagePanel = () => import('./UsagePanel')
const preloadPanels = () => Promise.all([loadTipsPanel(), loadUsagePanel()])
const TipsPanel = dynamic(() => loadTipsPanel().then((mod) => mod.TipsPanel))
const UsagePanel = dynamic(() => loadUsagePanel().then((mod) => mod.UsagePanel))

const USAGE_PANEL_WIDTH = 352
const TIPS_PANEL_WIDTH = 380

export interface HeaderToolsProps {
  panels: ReturnType<typeof useHeaderPanels>
  usage: {
    view: MessageUsageView
    isRefreshing: boolean
    retry: () => void
  }
  tips: {
    cards: TipCardView[]
    canDismiss: boolean
    onSeen: (id: string) => void
    onAction: (id: string) => void
    onDismiss: (id: string) => void
  }
  /** Opens the plan picker; focus comes back to the usage trigger. */
  onChoosePlan: () => void
  /** Extra messages this period, under the allowance. */
  extraMeter?: ReactNode
  /** Extra messages keep confirmations going past the plan. */
  extraCarriesOn?: boolean
}

function usageTone(
  view: MessageUsageView,
  extraCarriesOn: boolean
): HeaderTriggerTone {
  if (view.kind !== 'known') return 'neutral'
  if (view.state === 'exhausted') return extraCarriesOn ? 'neutral' : 'critical'
  if (view.state === 'warning') return 'warning'
  return 'neutral'
}

/**
 * Tips & updates and the messages-left indicator, at the end of the page
 * header on both main tabs. One panel at a time; each overlays the page.
 */
export function HeaderTools({
  panels,
  usage,
  tips,
  onChoosePlan,
  extraMeter,
  extraCarriesOn = false,
}: HeaderToolsProps) {
  const t = useTranslations('dashboard.headerTools')
  const { locale } = useLocaleInfo()
  const usagePanelId = useId()
  const tipsPanelId = useId()
  const { openPanel, toggle, close, usageTriggerRef, tipsTriggerRef } = panels
  useIdlePreload(preloadPanels)
  const { view } = usage
  // No entries and nothing open: the trigger stays away, as the old section
  // did. An open panel keeps it while its last entry is dismissed.
  const unreadTips = tips.cards.filter(
    ({ card }) => card.first_viewed_at === null
  ).length
  const unreadTipsLabel = formatCount(unreadTips, locale)
  const showTips = tips.cards.length > 0 || openPanel === 'tips'

  // On a phone "left" gives way so the button fits beside the period select;
  // screen readers still hear the full wording.
  const { mdUp } = useBreakpoints({ defaults: { mdUp: true } })
  const known = view.kind === 'known' && view.limit > 0
  const unlimited =
    known &&
    view.ownNumberUnlimited &&
    (view.pools?.ownNumber.remaining ?? 0) > 0
  const remaining = known && !unlimited ? view.remaining : null
  const usageCount =
    remaining === null
      ? null
      : { count: remaining, formatted: formatCount(remaining, locale) }
  const usageFullLabel = usageCount
    ? t('usage.trigger', usageCount)
    : t('usage.triggerUnknown')
  const usageLabel =
    usageCount && !mdUp ? t('usage.triggerShort', usageCount) : usageFullLabel

  return (
    <>
      {showTips && (
        <>
          <HeaderTrigger
            ref={tipsTriggerRef}
            icon={LightbulbIcon}
            label={t('tips.trigger')}
            tone={unreadTips > 0 ? 'magic' : 'neutral'}
            badge={unreadTips > 0 ? unreadTipsLabel : undefined}
            accessibilityLabel={
              unreadTips > 0
                ? t('tips.unreadTrigger', {
                    count: unreadTips,
                    formatted: unreadTipsLabel,
                  })
                : undefined
            }
            expanded={openPanel === 'tips'}
            controls={tipsPanelId}
            onClick={() => toggle('tips')}
          />
          {openPanel === 'tips' && (
            <HeaderPanel
              id={tipsPanelId}
              heading={t('tips.heading')}
              closeLabel={t('close')}
              width={TIPS_PANEL_WIDTH}
              anchorRef={tipsTriggerRef}
              onClose={close}
            >
              <TipsPanel {...tips} />
            </HeaderPanel>
          )}
        </>
      )}
      <HeaderTrigger
        ref={usageTriggerRef}
        icon={GaugeIcon}
        label={usageLabel}
        accessibilityLabel={
          usageLabel === usageFullLabel ? undefined : usageFullLabel
        }
        tone={usageTone(view, extraCarriesOn)}
        loading={view.kind === 'loading'}
        expanded={openPanel === 'usage'}
        controls={usagePanelId}
        onClick={() => toggle('usage')}
      />
      {openPanel === 'usage' && (
        <HeaderPanel
          id={usagePanelId}
          heading={t('usage.heading')}
          closeLabel={t('close')}
          width={USAGE_PANEL_WIDTH}
          anchorRef={usageTriggerRef}
          onClose={close}
        >
          <UsagePanel
            view={view}
            isRefreshing={usage.isRefreshing}
            onRetry={usage.retry}
            extraMeter={extraMeter}
            onChoosePlan={() => {
              close()
              onChoosePlan()
            }}
          />
        </HeaderPanel>
      )}
    </>
  )
}
