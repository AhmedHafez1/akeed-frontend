'use client'

import { useEffect, useId, useRef, useState } from 'react'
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
import {
  getFormatLocale,
  resolveSupportedLocale,
  type SupportedLocale,
} from '@/shared/lib/locale'
import type { OrderEditMoney } from '../api/customerOrderEditorApi'
import { optionMenus, pickOption } from '../model/optionMenus'
import { useCustomerOrderEditor } from '../model/useCustomerOrderEditor'

const sectionStyle = 'border-border space-y-3 border-b px-5 py-4'
const fieldStyle =
  'border-input bg-background text-foreground focus-visible:ring-ring h-11 w-full min-w-0 rounded-lg border px-3 text-base focus-visible:ring-2 focus-visible:outline-none'
const actionStyle = 'min-h-11 w-full whitespace-normal'

function reviewedAmount(
  money: OrderEditMoney,
  locale: SupportedLocale,
  signed = false
) {
  const [whole, fraction = ''] = money.amount.replace(/^-/, '').split('.')
  const formatter = new Intl.NumberFormat(
    `${getFormatLocale(locale)}-u-nu-latn`,
    {
      style: 'currency',
      currency: money.currencyCode,
      currencyDisplay: 'code',
    }
  )
  const places = Math.max(
    fraction.length,
    formatter.resolvedOptions().minimumFractionDigits ?? 0
  )
  const exact = new Intl.NumberFormat(`${getFormatLocale(locale)}-u-nu-latn`, {
    ...formatter.resolvedOptions(),
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
    .formatToParts(BigInt(whole))
    .map((part) =>
      part.type === 'fraction' ? fraction.padEnd(places, '0') : part.value
    )
    .join('')
  const sign = money.amount.startsWith('-')
    ? '-'
    : signed && /[1-9]/.test(money.amount)
      ? '+'
      : ''
  return sign + exact
}

export function CustomerOrderEditor() {
  const t = useTranslations('customerOrderEditor')
  const locale = resolveSupportedLocale(useLocale())
  const editor = useCustomerOrderEditor()
  const [showCancel, setShowCancel] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const keepEditingButton = useRef<HTMLButtonElement>(null)
  const fieldId = useId()
  const { state, order, issue, operation, review } = editor
  const reviewToken = review?.reviewToken
  useEffect(() => {
    if (reviewToken) heading.current?.focus()
  }, [reviewToken])
  useEffect(() => {
    if (catalogOpen) searchInput.current?.focus()
  }, [catalogOpen])
  const checking =
    editor.pending ||
    operation === 'submitting' ||
    operation === 'reviewing' ||
    operation === 'canceling'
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
      ? t(
          operation === 'canceling'
            ? 'canceling'
            : operation === 'reviewing'
              ? 'reviewing'
              : 'checking'
        )
      : review
        ? t('reviewTitle')
        : t(order?.productEdits ? 'editTitle' : 'title')

  const searchProducts = () => {
    setSubmittedSearch(search)
    void editor.searchCatalog(search)
  }

  return (
    <main className="bg-muted min-h-dvh px-3 py-3 sm:py-8">
      <article className="bg-card text-card-foreground border-border rounded-panel mx-auto max-w-[30rem] overflow-hidden border">
        <header
          className="border-border space-y-1 border-b px-5 py-4"
          aria-live="polite"
        >
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-2xl leading-tight font-bold"
          >
            {title}
          </h1>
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
              if (operation === 'retryCancel') return
              if (order.productEdits && !review && operation !== 'retrySave')
                void editor.reviewDraft()
              else void editor.submit()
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
                {editor.remainingLines.map((line) => {
                  const selectedId = editor.variants[line.id] ?? ''
                  const menus = optionMenus(line, selectedId)
                  return (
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
                      {!review && menus && menus.length > 0 ? (
                        <div
                          className={`grid gap-2 ${menus.length > 1 ? 'grid-cols-2' : ''}`}
                        >
                          {menus.map((menu) => (
                            <label
                              key={menu.name}
                              className="block min-w-0 space-y-1 text-sm font-semibold"
                            >
                              <span>
                                <bdi>{menu.name}</bdi>
                              </span>
                              <select
                                aria-label={t('optionFor', {
                                  option: menu.name,
                                  product: line.title,
                                })}
                                className={fieldStyle}
                                value={menu.value}
                                disabled={retrying}
                                onChange={(event) => {
                                  const picked = pickOption(
                                    line,
                                    selectedId,
                                    menu.name,
                                    event.currentTarget.value
                                  )
                                  if (!picked) return
                                  editor.selectVariant(
                                    line.id,
                                    picked.variantId
                                  )
                                  setAnnouncement(
                                    picked.changed
                                      .map((attribute) =>
                                        t('optionChanged', {
                                          option: attribute.name,
                                          value: attribute.value,
                                        })
                                      )
                                      .join(' ')
                                  )
                                }}
                              >
                                {menu.values.map((option) => (
                                  <option
                                    key={option.value}
                                    value={option.value}
                                    disabled={!option.available}
                                  >
                                    {option.available
                                      ? option.value
                                      : t('outOfStock', {
                                          variant: option.value,
                                        })}
                                  </option>
                                ))}
                              </select>
                            </label>
                          ))}
                        </div>
                      ) : !review && !menus && line.options.length > 0 ? (
                        <label className="block space-y-1 text-sm font-semibold">
                          <span>{t('variant')}</span>
                          <select
                            aria-label={t('variantFor', {
                              product: line.title,
                            })}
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
                            <bdi>
                              {line.options.find(
                                (option) =>
                                  option.id === editor.variants[line.id]
                              )?.title ?? line.variantTitle}
                            </bdi>
                          </p>
                        )
                      )}
                      {order.productEdits && line.removable && !review && (
                        <Button
                          type="button"
                          variant="ghost"
                          aria-label={t('removeFor', { product: line.title })}
                          className="text-destructive ms-auto flex min-h-11"
                          disabled={retrying}
                          onClick={() => editor.removeLine(line.id)}
                        >
                          {t('remove')}
                        </Button>
                      )}
                    </li>
                  )
                })}
                {editor.additions.map((item) => (
                  <li
                    key={item.variantId}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <bdi className="font-semibold">
                        {item.title} · {item.variantTitle}
                      </bdi>
                      <p className="text-muted-foreground text-sm">
                        {t('quantity', { count: item.quantity })}
                      </p>
                    </div>
                    {!review && (
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={t('removeFor', { product: item.title })}
                        className="text-destructive min-h-11"
                        disabled={retrying}
                        onClick={() => editor.removeAddition(item.variantId)}
                      >
                        {t('remove')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {!order.productEdits && !swappable && (
                <p className="text-muted-foreground text-sm">
                  {t('noAlternatives')}
                </p>
              )}
              <p className="sr-only" role="status">
                {announcement}
              </p>
              {editor.emptyDraft && <p role="status">{t('emptyDraft')}</p>}
              {!review &&
                order.lines
                  .filter((line) => editor.removals.includes(line.id))
                  .map((line) => (
                    <div
                      key={line.id}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-muted-foreground text-sm">
                        {t('removedProduct', { product: line.title })}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        className="min-h-11"
                        disabled={retrying}
                        onClick={() => editor.undoRemoval(line.id)}
                      >
                        {t('undo')}
                      </Button>
                    </div>
                  ))}
              {order.productEdits &&
                !review &&
                (catalogOpen ? (
                  <div className="space-y-2">
                    <label className="block space-y-1 text-sm font-semibold">
                      <span>{t('searchProducts')}</span>
                      <input
                        ref={searchInput}
                        type="search"
                        className={fieldStyle}
                        maxLength={100}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        disabled={retrying}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter') return
                          event.preventDefault()
                          searchProducts()
                        }}
                      />
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      className={actionStyle}
                      disabled={retrying}
                      onClick={searchProducts}
                    >
                      {t('search')}
                    </Button>
                    {editor.catalogState === 'loading' && (
                      <p role="status">{t('loading')}</p>
                    )}
                    {editor.catalogState === 'error' && (
                      <p role="alert">{t('connection')}</p>
                    )}
                    {editor.catalogState === 'idle' &&
                      !editor.catalog.items.length &&
                      !editor.catalog.nextCursor && <p>{t('noProducts')}</p>}
                    <ul className="divide-border divide-y">
                      {editor.catalog.items.map((item) => (
                        <li
                          key={item.variantId}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <bdi>
                            {item.title} · {item.variantTitle}
                          </bdi>
                          <Button
                            type="button"
                            variant="outline"
                            className="min-h-11 shrink-0"
                            aria-label={t('addFor', { product: item.title })}
                            disabled={retrying}
                            onClick={() => editor.addProduct(item)}
                          >
                            {t('add')}
                          </Button>
                        </li>
                      ))}
                    </ul>
                    {editor.catalog.nextCursor && (
                      <Button
                        type="button"
                        variant="outline"
                        className={actionStyle}
                        disabled={retrying || editor.catalogState === 'loading'}
                        onClick={() =>
                          void editor.searchCatalog(
                            submittedSearch,
                            editor.catalog.nextCursor ?? undefined
                          )
                        }
                      >
                        {t('moreProducts')}
                      </Button>
                    )}
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className={actionStyle}
                    disabled={retrying}
                    onClick={() => {
                      setCatalogOpen(true)
                      searchProducts()
                    }}
                  >
                    {t('addProducts')}
                  </Button>
                ))}
            </section>
            <footer className="space-y-2 px-5 py-4">
              {issue && (
                <div className="border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground rounded-control border px-3 py-2 text-sm">
                  <p role="alert">
                    {t(
                      order.productEdits && issue === 'stockChanged'
                        ? 'productStockChanged'
                        : issue
                    )}
                  </p>
                  {((!order.productEdits && issue === 'stockChanged') ||
                    issue === 'orderChanged') && (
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
              {review && (
                <dl className="space-y-2">
                  {(
                    [
                      ['originalTotal', review.originalTotal],
                      ['updatedTotal', review.updatedTotal],
                      ['difference', review.difference],
                    ] as const
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className={`flex flex-wrap justify-between gap-2 ${label === 'updatedTotal' ? 'border-border border-t pt-2 font-bold' : ''}`}
                    >
                      <dt>{t(label)}</dt>
                      <dd>
                        <bdi dir="ltr">
                          {reviewedAmount(
                            value,
                            locale,
                            label === 'difference'
                          )}
                        </bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {!order.productEdits && (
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
              )}
              {!editor.emptyDraft && (
                <Button
                  type="submit"
                  className={actionStyle}
                  disabled={operation === 'retryCancel'}
                >
                  {operation === 'retrySave'
                    ? t('retrySave')
                    : t(
                        review
                          ? 'confirm'
                          : order.productEdits
                            ? 'review'
                            : swappable
                              ? 'save'
                              : 'confirmOrder'
                      )}
                </Button>
              )}
              {review && (
                <Button
                  type="button"
                  variant="outline"
                  className={actionStyle}
                  disabled={retrying}
                  onClick={editor.keepEditing}
                >
                  {t('keepEditing')}
                </Button>
              )}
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
