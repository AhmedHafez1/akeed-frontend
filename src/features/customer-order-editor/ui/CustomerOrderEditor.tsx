'use client'

import { useId, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { formatAmount } from '@/shared/lib/money'
import { resolveSupportedLocale } from '@/shared/lib/locale'
import { useCustomerOrderEditor } from '../model/useCustomerOrderEditor'

const sectionStyle = 'border-border space-y-3 border-b px-5 py-4'
const fieldStyle =
  'border-input bg-background text-foreground focus-visible:ring-ring h-11 w-full min-w-0 rounded-lg border px-3 text-base focus-visible:ring-2 focus-visible:outline-none'
const actionStyle = 'min-h-11 w-full whitespace-normal'

export function CustomerOrderEditor() {
  const t = useTranslations('customerOrderEditor')
  const locale = resolveSupportedLocale(useLocale())
  const editor = useCustomerOrderEditor()
  const [showCancel, setShowCancel] = useState(false)
  const keepEditingButton = useRef<HTMLButtonElement>(null)
  const fieldId = useId()
  const { state, order, issue, operation } = editor
  const checking =
    editor.pending || operation === 'submitting' || operation === 'canceling'
  const retrying = operation === 'retrySave' || operation === 'retryCancel'
  const terminal =
    state === 'expired' ||
    state === 'unavailable' ||
    state === 'confirmed' ||
    state === 'canceled'
  const swappable = order?.lines.some((line) => line.options.length > 0)
  const title = terminal
    ? t(state)
    : checking
      ? t(operation === 'canceling' ? 'canceling' : 'checking')
      : t('title')

  return (
    <main className="bg-muted min-h-dvh px-3 py-3 sm:py-8">
      <article className="bg-card text-card-foreground border-border rounded-panel mx-auto max-w-[30rem] overflow-hidden border">
        <header
          className="border-border space-y-1 border-b px-5 py-4"
          aria-live="polite"
        >
          <h1 className="text-2xl leading-tight font-bold">{title}</h1>
          {order && state !== 'expired' && (
            <p className="text-muted-foreground text-sm">
              <bdi dir="ltr">{order.number}</bdi>
            </p>
          )}
        </header>
        {state === 'loading' && (
          <p className="text-muted-foreground px-5 py-4" role="status">
            {t('loading')}
          </p>
        )}
        {state === 'expired' && <p className="px-5 py-4">{t('expiredHelp')}</p>}
        {state === 'unavailable' && (
          <p className="px-5 py-4">{t('unavailableHelp')}</p>
        )}
        {state === 'ready' && !checking && !order && issue && (
          <div className="space-y-3 px-5 py-4">
            <p role="alert">{t(issue)}</p>
            <Button type="button" onClick={() => void editor.reload()}>
              {t('retry')}
            </Button>
          </div>
        )}
        {state === 'ready' && !checking && order && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (operation !== 'retryCancel') void editor.submit()
            }}
          >
            <section
              className={sectionStyle}
              aria-labelledby={`${fieldId}-items`}
            >
              <h2 id={`${fieldId}-items`} className="font-bold">
                {t('items')}
              </h2>
              <ul className="divide-border divide-y">
                {order.lines.map((line) => (
                  <li
                    key={line.id}
                    className="space-y-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <h3 className="font-semibold">
                        <bdi>{line.title}</bdi>
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {t('quantity', { count: line.quantity })}
                      </p>
                    </div>
                    {line.options.length > 0 ? (
                      <label className="block space-y-1 text-sm font-semibold">
                        <span>{t('variant')}</span>
                        <select
                          aria-label={t('variantFor', { product: line.title })}
                          className={fieldStyle}
                          value={editor.variants[line.id] ?? ''}
                          disabled={retrying}
                          onChange={(event) =>
                            editor.selectVariant(
                              line.id,
                              event.currentTarget.value
                            )
                          }
                        >
                          <option value="">
                            {line.variantTitle || t('currentVariant')}
                          </option>
                          {line.options.map((option) => (
                            <option
                              key={option.id}
                              value={option.id}
                              disabled={!option.available}
                            >
                              {option.available
                                ? option.title
                                : t('outOfStock', { variant: option.title })}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      line.variantTitle && (
                        <p className="text-sm">
                          <bdi>{line.variantTitle}</bdi>
                        </p>
                      )
                    )}
                  </li>
                ))}
              </ul>
              {!swappable && (
                <p className="text-muted-foreground text-sm">
                  {t('noAlternatives')}
                </p>
              )}
            </section>
            <footer className="space-y-2 px-5 py-4">
              {issue && (
                <div className="border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground rounded-control border px-3 py-2 text-sm">
                  <p role="alert">{t(issue)}</p>
                  {(issue === 'stockChanged' || issue === 'orderChanged') && (
                    <Button
                      className="mt-1 h-auto p-0"
                      type="button"
                      variant="link"
                      onClick={() => void editor.reload()}
                    >
                      {t('reload')}
                    </Button>
                  )}
                </div>
              )}
              <p className="flex flex-wrap justify-between gap-2 font-bold">
                <span>{t('cod')}</span>
                <bdi dir="ltr">
                  {formatAmount(
                    Number(order.total.amount),
                    order.total.currencyCode,
                    locale
                  )}
                </bdi>
              </p>
              <Button
                type="submit"
                className={actionStyle}
                disabled={operation === 'retryCancel'}
              >
                {operation === 'retrySave'
                  ? t('retrySave')
                  : swappable
                    ? t('save')
                    : t('confirmOrder')}
              </Button>
              <Dialog open={showCancel} onOpenChange={setShowCancel}>
                <DialogTrigger asChild>
                  <Button
                    className={`${actionStyle} text-destructive hover:text-destructive`}
                    type="button"
                    variant="ghost"
                    disabled={operation === 'retrySave'}
                  >
                    {operation === 'retryCancel'
                      ? t('retryCancel')
                      : t('cancel')}
                  </Button>
                </DialogTrigger>
                <DialogContent
                  className="w-[calc(100%-1.5rem)] max-w-sm"
                  hideClose
                  onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    keepEditingButton.current?.focus()
                  }}
                >
                  <DialogTitle>{t('cancelTitle')}</DialogTitle>
                  <DialogDescription>{t('cancelHelp')}</DialogDescription>
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      className={actionStyle}
                      variant="destructive"
                      onClick={() => {
                        setShowCancel(false)
                        void editor.cancel()
                      }}
                    >
                      {t('cancel')}
                    </Button>
                    <DialogClose asChild>
                      <Button
                        ref={keepEditingButton}
                        type="button"
                        className={actionStyle}
                        variant="ghost"
                      >
                        {t('keepEditing')}
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </footer>
          </form>
        )}
      </article>
    </main>
  )
}
