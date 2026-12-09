'use client'

import { useState } from 'react'
import { Banner } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import type {
  ExtraMessagesBannerKind,
  ExtraMessagesView,
} from '@/features/billing/domain/extraMessages'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'
import { SwitchOnExtraMessagesModal } from './SwitchOnExtraMessagesModal'

/** Scale has no larger plan to offer. */
const TOP_PLAN_ID = 'business'

interface ExtraMessagesBannerProps {
  kind: ExtraMessagesBannerKind
  view: ExtraMessagesView
  isSaving: boolean
  /** Owners and admins act; others see the state only. */
  canEdit: boolean
  onSwitchOn: (capMicros: number) => Promise<unknown>
  onDismiss: () => void
  /** Settings › Plan, where the limit is changed. */
  onChangeLimit: () => void
  onUpgrade: () => void
}

/**
 * The dashboard's word on extra messages: an offer as the plan runs low,
 * and, once confirmations pause (plan used up and off, limit reached, or a
 * raised rate to accept), the way to resume. It takes the place of the
 * plan's own "used all your messages" warning for these stores.
 */
export function ExtraMessagesBanner({
  kind,
  view,
  isSaving,
  canEdit,
  onSwitchOn,
  onDismiss,
  onChangeLimit,
  onUpgrade,
}: ExtraMessagesBannerProps) {
  const t = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const [isSwitchingOn, setIsSwitchingOn] = useState(false)
  // Staff cannot switch on, so an offer would only be noise to them.
  if (view.rateMicros === null || (kind === 'offer' && !canEdit)) return null

  const rate = format.money(view.rateMicros)
  const cap = format.money(view.capMicros ?? 0)
  const canUpgrade = view.planId !== TOP_PLAN_ID
  const held =
    view.heldOrders > 0
      ? t('banners.held', format.count(view.heldOrders))
      : null
  const action = (content: string, onAction: () => void) =>
    canEdit ? { content, onAction } : undefined
  const switchOn = action(t('banners.offAction'), () => setIsSwitchingOn(true))

  let banner
  switch (kind) {
    case 'offer':
      banner = (
        <Banner
          tone="info"
          title={t('banners.offerTitle')}
          action={action(t('switchOn'), () => setIsSwitchingOn(true))}
          secondaryAction={action(t('banners.later'), onDismiss)}
        >
          <p>{t('banners.offerBody', { rate })}</p>
        </Banner>
      )
      break
    case 'off':
      banner = (
        <Banner
          tone="critical"
          title={t('banners.offTitle')}
          action={switchOn}
          secondaryAction={
            canUpgrade ? action(t('banners.upgrade'), onUpgrade) : undefined
          }
        >
          <p>
            {[
              t('banners.offBody'),
              held,
              t(canUpgrade ? 'banners.offWays' : 'banners.offWaysTop'),
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
        </Banner>
      )
      break
    case 'near':
      banner = (
        <Banner
          tone="warning"
          title={t('banners.nearTitle', {
            spent: format.money(view.period?.micros ?? 0),
            cap,
          })}
          action={action(t('changeLimit'), onChangeLimit)}
        >
          <p>{t('banners.nearBody')}</p>
        </Banner>
      )
      break
    case 'cap': {
      const date = format.date(view.period?.end ?? null) ?? ''
      banner = (
        <Banner
          tone="critical"
          title={t('banners.capTitle', { cap })}
          action={action(t('banners.raise'), onChangeLimit)}
          secondaryAction={
            canUpgrade ? action(t('banners.upgrade'), onUpgrade) : undefined
          }
        >
          <p>
            {[
              held,
              t(canUpgrade ? 'banners.capWays' : 'banners.capWaysTop', {
                date,
              }),
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
        </Banner>
      )
      break
    }
    case 'waiting':
      banner = (
        <Banner
          tone="warning"
          title={t('banners.waitingTitle')}
          action={
            canUpgrade ? action(t('banners.upgrade'), onUpgrade) : undefined
          }
        >
          <p>{[t('banners.waitingBody'), held].filter(Boolean).join(' ')}</p>
        </Banner>
      )
      break
    case 'rate': {
      const keep = view.capMicros ?? view.capLimits?.defaultMicros ?? 0
      banner = (
        <Banner
          tone="critical"
          title={t('banners.rateTitle')}
          action={
            canEdit
              ? {
                  content: t('banners.rateAction', { rate }),
                  loading: isSaving,
                  onAction: () => void onSwitchOn(keep).catch(() => {}),
                }
              : undefined
          }
        >
          <p>
            {[t('banners.rateBody', { rate }), held].filter(Boolean).join(' ')}
          </p>
        </Banner>
      )
      break
    }
  }

  return (
    <>
      {banner}
      {isSwitchingOn && (
        <SwitchOnExtraMessagesModal
          open
          view={view}
          isSaving={isSaving}
          onClose={() => setIsSwitchingOn(false)}
          onSwitchOn={onSwitchOn}
        />
      )}
    </>
  )
}
