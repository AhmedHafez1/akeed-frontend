'use client'

import { useState } from 'react'
import { BlockStack, Modal, Text } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import {
  capInputText,
  parseCapInput,
  type CapInputProblem,
  type ExtraMessagesView,
} from '@/features/billing/domain/extraMessages'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'
import { ExtraMessagesLimitField } from './ExtraMessagesLimitField'

interface SwitchOnExtraMessagesModalProps {
  open: boolean
  view: ExtraMessagesView
  isSaving: boolean
  onClose: () => void
  /** Saves the switch and cap; resolves once the server agreed. */
  onSwitchOn: (capMicros: number) => Promise<unknown>
}

/**
 * Where the merchant agrees to the plan's rate and a spending limit. The
 * limit starts at the plan's default; orders already waiting are named,
 * since they send as soon as extra messages are on.
 */
export function SwitchOnExtraMessagesModal({
  open,
  view,
  isSaving,
  onClose,
  onSwitchOn,
}: SwitchOnExtraMessagesModalProps) {
  const t = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const limits = view.capLimits
  const rateMicros = view.rateMicros
  const [value, setValue] = useState(() =>
    capInputText(view.capMicros ?? limits?.defaultMicros ?? 0)
  )
  const [problem, setProblem] = useState<CapInputProblem | null>(null)
  const [failed, setFailed] = useState(false)
  if (!limits || rateMicros === null) return null

  const confirm = async () => {
    const parsed = parseCapInput(value, limits)
    if ('problem' in parsed) {
      setProblem(parsed.problem)
      return
    }
    setFailed(false)
    try {
      await onSwitchOn(parsed.capMicros)
      onClose()
    } catch {
      setFailed(true)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modal.title')}
      primaryAction={{
        content: t('modal.confirm'),
        loading: isSaving,
        onAction: () => void confirm(),
      }}
      secondaryActions={[{ content: t('cancel'), onAction: onClose }]}
    >
      <Modal.Section>
        <BlockStack gap="400">
          <Text as="p" variant="headingLg">
            {t('modal.rate', { rate: format.money(rateMicros) })}
          </Text>
          <ExtraMessagesLimitField
            value={value}
            onChange={(next) => {
              setValue(next)
              setProblem(null)
            }}
            problem={problem}
            rateMicros={rateMicros}
            limits={limits}
            disabled={isSaving}
          />
          {view.heldOrders > 0 && (
            <Text as="p" fontWeight="semibold">
              {t('modal.held', format.count(view.heldOrders))}
            </Text>
          )}
          <Text as="p" tone="subdued">
            {t('modal.billing')}
          </Text>
          {failed && (
            <Text as="p" tone="critical">
              {t('saveError')}
            </Text>
          )}
        </BlockStack>
      </Modal.Section>
    </Modal>
  )
}
