'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import {
  refusedOrderCostErrorKey,
  useSetRefusedOrderCostMutation,
} from '../api/savingsApi'
import { formatOrderAmount } from '../lib/orderDisplay'
import type { MoneySaved } from '../model/dashboard.model'
import { moneySavedView, parseRefusedOrderCost } from './moneySaved'

/**
 * The money saved card: its figure and line, and the cost field owners and
 * admins open from it. The skin says how a saved cost is announced.
 */
export function useMoneySaved({
  savings,
  canEdit,
  onSaved,
}: {
  savings: MoneySaved
  canEdit: boolean
  onSaved?: (message: string) => void
}) {
  const t = useTranslations('dashboard.savings')
  const { locale } = useLocaleInfo()
  const view = moneySavedView(savings)
  const mutation = useSetRefusedOrderCostMutation()
  const [isOpen, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  const currency = view.currency
  const money = (amount: number) => formatOrderAmount(amount, currency, locale)

  const open = () => {
    setDraft(view.kind === 'amount' ? String(view.perOrder) : '')
    setError(null)
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    setError(null)
  }

  const { mutateAsync } = mutation
  const save = async () => {
    const amount = parseRefusedOrderCost(draft)
    if (amount === null || !currency) {
      setError(t('errors.invalid'))
      return
    }
    try {
      await mutateAsync({ amount, currency })
      setOpen(false)
      onSaved?.(t('saved'))
    } catch (failure) {
      setError(t(`errors.${refusedOrderCostErrorKey(failure)}`))
    }
  }

  return {
    title: t('title'),
    /** The big figure: the amount, or the order count while no cost is set. */
    value:
      view.kind === 'amount'
        ? money(view.amount)
        : t('count', { count: view.orders }),
    hasAmount: view.kind === 'amount',
    /**
     * The line under the figure: "No canceled orders", or the count and the
     * cost of one order. Amounts are left-to-right islands (see
     * formatOrderAmount), so skins render them in `<bdi dir="ltr">`.
     */
    detail:
      view.kind !== 'amount'
        ? null
        : view.orders === 0
          ? t('none')
          : {
              orders: t('count', { count: view.orders }),
              cost: money(view.perOrder),
            },
    estimate: view.kind === 'amount' && view.estimate ? t('estimate') : null,
    /** "Change" beside the line, or "Add your cost" while there is none. */
    action:
      !canEdit || !currency
        ? null
        : view.kind === 'amount'
          ? { label: t('change'), ariaLabel: t('changeLabel') }
          : { label: t('addCost'), ariaLabel: t('addCost') },
    editor: {
      isOpen,
      open,
      close,
      draft,
      setDraft: (value: string) => {
        setDraft(value)
        setError(null)
      },
      save: () => void save(),
      isSaving: mutation.isPending,
      error,
      currency: currency ?? '',
      labels: {
        field: t('field'),
        hint: t('hint'),
        save: t('save'),
        cancel: t('cancel'),
      },
    },
  }
}

export type MoneySavedState = ReturnType<typeof useMoneySaved>
