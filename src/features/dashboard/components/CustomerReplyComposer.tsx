'use client'

import { useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useCreditMoney } from '@/features/billing'
import { withLocale } from '@/shared/lib/locale'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { akButton } from '@/shared/ui/ak-styles'
import type { ReplyAlert, ReplyCost } from '../domain/useCustomerReply'

export const REPLY_MAX_LENGTH = 1000

function CreditPrice({ amount }: { amount: number }) {
  const money = useCreditMoney()
  return (
    <bdi dir="ltr" className="whitespace-nowrap">
      {money.format(amount)}
    </bdi>
  )
}

export function CustomerReplyComposer({
  shared,
  cost,
  text,
  onText,
  onSend,
  busy,
  alert,
}: {
  /** Whether the reply goes from Akeed's number rather than the store's. */
  shared: boolean
  cost: ReplyCost | null
  text: string
  onText: (text: string) => void
  onSend: () => void
  busy: boolean
  alert: ReplyAlert | null
}) {
  const m = useTranslations('dashboard.customerMessages')
  const { locale } = useLocaleInfo()
  const [focused, setFocused] = useState(false)
  const trimmed = text.trim()
  const ready = !busy && trimmed.length > 0 && text.length <= REPLY_MAX_LENGTH
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && ready) {
      event.preventDefault()
      onSend()
    }
  }
  const price =
    cost?.unit === 'credit' ? (
      <CreditPrice amount={cost.amount} />
    ) : cost ? (
      m('composer.oneMessage')
    ) : null
  return (
    <div>
      {alert && (
        <div
          role="alert"
          className="bg-destructive-subtle text-destructive-subtle-foreground mb-2 flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-xs"
        >
          <span>{m(`composer.alert.${alert}`)}</span>
          {alert === 'balance' && (
            <Link
              href={withLocale('/billing', locale)}
              className="ak-focus shrink-0 font-semibold underline"
            >
              {m('composer.topUp')}
            </Link>
          )}
        </div>
      )}
      <textarea
        aria-label={m('composer.label')}
        placeholder={m('composer.placeholder')}
        dir="auto"
        rows={focused || text ? 3 : 2}
        maxLength={REPLY_MAX_LENGTH}
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => onText(event.target.value)}
        onKeyDown={keyDown}
        className="ak-focus block max-h-40 w-full resize-none rounded-lg border border-current/25 bg-transparent px-3 py-2.5 text-sm leading-relaxed placeholder:opacity-60"
      />
      <div className="mt-2 flex items-center gap-2.5">
        <span className="min-w-0 flex-1 text-xs leading-snug opacity-75">
          {price &&
            m.rich(shared ? 'composer.fromAkeed' : 'composer.fromOwn', {
              price: () => price,
            })}
        </span>
        {text.length > 0 && (
          <span dir="ltr" className="text-xs tabular-nums opacity-75">
            {text.length}/{REPLY_MAX_LENGTH}
          </span>
        )}
        <button
          type="button"
          disabled={!ready}
          onClick={onSend}
          className={
            akButton({ variant: 'primary', size: 'row' }) +
            ' shrink-0 disabled:opacity-45'
          }
        >
          {m('composer.send')}
        </button>
      </div>
    </div>
  )
}
