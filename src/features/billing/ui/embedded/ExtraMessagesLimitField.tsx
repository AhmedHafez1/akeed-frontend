'use client'

import { TextField } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import {
  messagesForCap,
  parseCapInput,
  type CapInputProblem,
} from '@/features/billing/domain/extraMessages'
import { useExtraMessagesFormat } from '@/features/billing/domain/useExtraMessagesFormat'

interface ExtraMessagesLimitFieldProps {
  value: string
  onChange: (value: string) => void
  /** A problem found on save, shown under the field until it changes. */
  problem: CapInputProblem | null
  rateMicros: number
  limits: { minMicros: number; maxMicros: number }
  disabled?: boolean
}

/**
 * The monthly spending limit in dollars. Its help turns the limit into
 * messages at the plan's rate; a problem says how to fix the value.
 */
export function ExtraMessagesLimitField({
  value,
  onChange,
  problem,
  rateMicros,
  limits,
  disabled,
}: ExtraMessagesLimitFieldProps) {
  const t = useTranslations('billing.extraMessages')
  const format = useExtraMessagesFormat()
  const parsed = parseCapInput(value, limits)
  const range = {
    min: format.money(limits.minMicros),
    max: format.money(limits.maxMicros),
  }
  const help =
    'capMicros' in parsed
      ? t('limitHelp', {
          ...range,
          ...format.count(messagesForCap(parsed.capMicros, rateMicros)),
        })
      : undefined

  return (
    <div className="max-w-[22rem]">
      <TextField
        label={t('limitLabel')}
        prefix="$"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={onChange}
        disabled={disabled}
        helpText={problem ? undefined : help}
        error={problem ? t(`limitErrors.${problem}`, range) : undefined}
      />
    </div>
  )
}
