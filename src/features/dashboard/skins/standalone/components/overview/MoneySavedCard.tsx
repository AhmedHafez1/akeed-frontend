'use client'

import { useEffect, useId, useRef } from 'react'
import { PiggyBank } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { akButton, akCard, akLink, akPill, notify } from '@/shared/ui'
import { useMoneySaved } from '@/features/dashboard/domain/useMoneySaved'
import type { MoneySaved } from '@/features/dashboard/model/dashboard.model'

/**
 * What the orders canceled through Akeed saved the store, with the cost of
 * one refused order that owners and admins can change in place.
 */
export function MoneySavedCard({
  savings,
  canEdit,
}: {
  savings: MoneySaved
  canEdit: boolean
}) {
  const card = useMoneySaved({
    savings,
    canEdit,
    onSaved: (message) => notify.success({ message }),
  })
  const { editor } = card
  const rootRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const fieldId = useId()
  const hintId = useId()
  const errorId = useId()

  useEffect(() => {
    if (!editor.isOpen) return
    inputRef.current?.focus()
    inputRef.current?.select()
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) editor.close()
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [editor, editor.isOpen])

  const close = () => {
    editor.close()
    triggerRef.current?.focus()
  }

  return (
    <section ref={rootRef} className={cn(akCard, 'relative block px-6 py-5')}>
      <h2 className="text-ak-body text-ink-muted flex items-center gap-2">
        <PiggyBank
          aria-hidden="true"
          className="text-brand size-4.5 shrink-0"
        />
        <span className="truncate">{card.title}</span>
      </h2>
      <p
        className={cn(
          'text-ak-kpi mt-3 tabular-nums',
          card.hasAmount ? 'text-ink' : 'text-ink-muted'
        )}
      >
        <bdi dir={card.hasAmount ? 'ltr' : undefined}>{card.value}</bdi>
      </p>
      {(card.detail || card.estimate || (card.action && card.hasAmount)) && (
        <p className="text-ak-caption text-ink-muted mt-2 flex flex-wrap items-center gap-2">
          {typeof card.detail === 'string' && <span>{card.detail}</span>}
          {card.detail && typeof card.detail !== 'string' && (
            <span>
              <bdi>{card.detail.orders}</bdi> ×{' '}
              <bdi dir="ltr">{card.detail.cost}</bdi>
            </span>
          )}
          {card.estimate && (
            <span className={akPill({ tone: 'neutral' })}>{card.estimate}</span>
          )}
          {card.action && card.hasAmount && (
            <button
              ref={triggerRef}
              type="button"
              aria-label={card.action.ariaLabel}
              aria-expanded={editor.isOpen}
              onClick={editor.isOpen ? close : editor.open}
              className={cn(akLink, 'text-ak-caption')}
            >
              {card.action.label}
            </button>
          )}
        </p>
      )}
      {card.action && !card.hasAmount && (
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={editor.isOpen}
          onClick={editor.isOpen ? close : editor.open}
          className={cn(akButton({ variant: 'tinted', size: 'table' }), 'mt-3')}
        >
          {card.action.label}
        </button>
      )}

      {editor.isOpen && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            editor.save()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
          className={cn(
            akCard,
            'shadow-ak-float absolute inset-x-3 top-full z-20 mt-2 p-4 sm:inset-x-auto sm:end-3 sm:w-75'
          )}
        >
          <label
            htmlFor={fieldId}
            className="text-ak-body text-ink font-semibold"
          >
            {editor.labels.field}
          </label>
          <p id={hintId} className="text-ak-caption text-ink-muted mt-0.5">
            {editor.labels.hint}
          </p>
          <div
            className={cn(
              'border-control-border bg-surface rounded-ak-control focus-within:ring-brand mt-2.5 flex h-10 items-center overflow-hidden border focus-within:ring-2',
              editor.error && 'border-ak-danger'
            )}
          >
            <span className="text-ak-caption text-ink-muted bg-surface-sunken border-line flex h-full items-center border-e px-2.5">
              {editor.currency}
            </span>
            <input
              ref={inputRef}
              id={fieldId}
              inputMode="decimal"
              autoComplete="off"
              dir="ltr"
              value={editor.draft}
              onChange={(event) => editor.setDraft(event.target.value)}
              aria-invalid={editor.error ? true : undefined}
              aria-describedby={editor.error ? `${hintId} ${errorId}` : hintId}
              disabled={editor.isSaving}
              className="text-ak-body text-ink h-full min-w-0 flex-1 bg-transparent px-2.5 tabular-nums outline-none"
            />
          </div>
          {editor.error && (
            <p
              id={errorId}
              role="alert"
              className="text-ak-caption text-ak-danger mt-1.5"
            >
              {editor.error}
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className={akButton({ variant: 'secondary', size: 'row' })}
            >
              {editor.labels.cancel}
            </button>
            <button
              type="submit"
              disabled={editor.isSaving}
              className={akButton({ variant: 'primary', size: 'row' })}
            >
              {editor.labels.save}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
