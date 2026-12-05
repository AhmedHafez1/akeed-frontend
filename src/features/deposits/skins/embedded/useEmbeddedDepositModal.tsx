'use client'

import { useEffect, useState, type ReactNode } from 'react'
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Checkbox,
  Icon,
  InlineStack,
  SkeletonBodyText,
  Spinner,
  Text,
  type ModalProps,
} from '@shopify/polaris'
import {
  CheckIcon,
  ClipboardIcon,
  FileIcon,
  ImportIcon,
  ViewIcon,
} from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { formatMoney } from '@/shared/lib/money'
import type { DepositDecisionError } from '../../api/depositApi'
import {
  useDeposit,
  useDepositDecision,
  useReceiptLink,
} from '../../hooks/useDeposit'
import {
  depositFooter,
  depositMoneyStage,
  needsConfirmation,
  type DepositAction,
  type DepositDetail,
  type DepositMoneyStage,
} from '../../model/deposit.model'
import styles from './EmbeddedDeposit.module.css'

const ltr = (chunks: ReactNode) => <bdi dir="ltr">{chunks}</bdi>

export interface EmbeddedDepositOrder {
  verificationId: string
  /** "#1187" or the fallback title. */
  orderLabel: string
  /** The order's total as minor units, from the row, while the deposit has none. */
  orderTotalMinor: number | null
  canceled: boolean
  /** Owner or admin; the server's `allowedActions` are empty otherwise. */
  canWrite: boolean
  formatTime: (iso: string | null | undefined) => string
}

/** What the details modal shows for a deposit order. */
export interface EmbeddedDepositModal {
  /** False while the order has no deposit: the modal stays as it was. */
  active: boolean
  deposit?: DepositDetail
  /** Replaces the title on a confirm step. */
  title?: string
  /** Shown above the rest of the details; on a confirm step, the only body. */
  body: ReactNode
  /** True on a confirm step or the full-size receipt: hide the rest. */
  exclusive: boolean
  primaryAction?: ModalProps['primaryAction']
  secondaryActions?: ModalProps['secondaryActions']
  footer?: ReactNode
}

type Mode =
  | { kind: 'details' }
  | { kind: 'confirm'; action: DepositAction }
  | { kind: 'receipt' }

function useMoney(currency: string) {
  const { locale } = useLocaleInfo()
  return (minor: number | null | undefined) =>
    minor === null || minor === undefined
      ? '—'
      : formatMoney(minor, currency, locale)
}

/** Plain digits for the courier's COD field: 1050.00. */
function plainAmount(minor: number): string {
  return (minor / 100).toFixed(2)
}

function MoneyStrip({
  deposit,
  stage,
  orderTotalMinor,
}: {
  deposit: DepositDetail
  stage: Exclude<DepositMoneyStage, 'hidden'>
  orderTotalMinor: number | null
}) {
  const t = useTranslations('deposits.details')
  const money = useMoney(deposit.currency)
  const { copy, copied } = useCopyToClipboard(() => undefined)
  const total = deposit.orderTotalMinor ?? orderTotalMinor
  const depositMinor =
    stage === 'waived'
      ? 0
      : stage === 'accepted'
        ? (deposit.receivedAmountMinor ?? deposit.requestedAmountMinor)
        : deposit.requestedAmountMinor
  // Before acceptance this is a projection, shown dimmed as such; afterwards
  // it is the server's amount.
  const cod =
    stage === 'pending'
      ? total === null
        ? null
        : Math.max(0, total - deposit.requestedAmountMinor)
      : (deposit.codToCollectMinor ?? (stage === 'waived' ? total : null))
  const showCod =
    deposit.handoffState !== 'reconciliation_required' &&
    deposit.handoffState !== 'review_required' &&
    deposit.handoffState !== 'reviewing' &&
    (stage === 'pending' || cod !== null)
  const depositLabel =
    stage === 'pending'
      ? t('depositRequested')
      : stage === 'waived'
        ? t('depositSkipped')
        : t('depositReceived')
  const cell = (label: string, value: string, op?: string) => (
    <div className={styles.cell}>
      <Text as="p" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text as="p" variant="headingSm">
        {op && (
          <span className={styles.op} aria-hidden="true">
            {op}
          </span>
        )}
        <bdi>{value}</bdi>
      </Text>
    </div>
  )
  return (
    <div className={styles.strip}>
      {cell(t('orderTotal'), money(total))}
      {cell(depositLabel, money(depositMinor), '−')}
      {showCod && (
        <div
          className={`${styles.cell} ${styles.cod} ${stage === 'pending' ? styles.codPending : ''}`}
        >
          <InlineStack
            align="space-between"
            blockAlign="center"
            gap="200"
            wrap={false}
          >
            <BlockStack gap="050">
              <Text as="p" variant="bodySm" tone="subdued">
                {stage === 'pending'
                  ? `${t('cod')} · ${t('ifAccepted')}`
                  : t('cod')}
              </Text>
              <Text
                as="p"
                variant="headingLg"
                tone={stage === 'pending' ? 'subdued' : undefined}
              >
                <span className={styles.op} aria-hidden="true">
                  =
                </span>
                <bdi>{money(cod)}</bdi>
              </Text>
            </BlockStack>
            {stage !== 'pending' && cod !== null && (
              <Button
                icon={ClipboardIcon}
                accessibilityLabel={t('copyCod')}
                onClick={() => void copy(plainAmount(cod))}
              >
                {copied ? t('copied') : t('copy')}
              </Button>
            )}
          </InlineStack>
        </div>
      )}
    </div>
  )
}

function ReceiptPanel({
  deposit,
  verificationId,
  canceled,
  replaced,
  formatTime,
  onViewFull,
  imageUrl,
  linkState,
  onDownload,
}: {
  deposit: DepositDetail
  verificationId: string
  canceled: boolean
  replaced: boolean
  formatTime: (iso: string | null | undefined) => string
  onViewFull: () => void
  imageUrl: string | null
  linkState: 'idle' | 'loading' | 'ready' | 'unavailable'
  onDownload: () => void
}) {
  const t = useTranslations('deposits.details')
  const money = useMoney(deposit.currency)
  const receipt = deposit.receipt
  const isPdf = receipt?.contentType === 'application/pdf'
  const empty = (text: string) => (
    <div className={styles.empty}>
      <Text as="p" tone="subdued" alignment="center">
        {text}
      </Text>
    </div>
  )

  let media: ReactNode
  if (!receipt)
    media = empty(
      deposit.dueAt
        ? t('noReceiptDue', { time: formatTime(deposit.dueAt) })
        : t('noReceipt')
    )
  else if (receipt.state === 'pending') media = empty(t('receiptSaving'))
  else if (receipt.state === 'failed') media = empty(t('receiptUnavailable'))
  else if (receipt.state === 'expired' || receipt.state === 'redacted')
    media = empty(t('receiptExpired'))
  else if (isPdf)
    media = (
      <div className={styles.empty}>
        <BlockStack gap="200" inlineAlign="center">
          <Icon source={FileIcon} tone="subdued" />
          <Button
            icon={ImportIcon}
            loading={linkState === 'loading'}
            onClick={onDownload}
          >
            {t('downloadPdf')}
          </Button>
        </BlockStack>
      </div>
    )
  else if (linkState === 'unavailable') media = empty(t('receiptLinkFailed'))
  else if (!imageUrl) media = <SkeletonBodyText lines={8} />
  else
    media = (
      <button
        type="button"
        className={styles.receiptButton}
        aria-label={t('viewFull')}
        onClick={onViewFull}
      >
        {/* A signed, short-lived link: next/image would proxy and cache it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={t('receiptAlt')}
          className={styles.receiptImage}
          referrerPolicy="no-referrer"
        />
        <span className={styles.zoom}>
          <Icon source={ViewIcon} /> {t('viewFull')}
        </span>
      </button>
    )

  const saved = receipt?.state === 'saved'
  const row = (label: string, value: ReactNode, strong?: boolean) => (
    <InlineStack align="space-between" gap="300" wrap={false}>
      <Text as="span" variant="bodyMd" tone="subdued">
        {label}
      </Text>
      <Text as="span" variant="bodyMd" fontWeight={strong ? 'bold' : 'regular'}>
        {value}
      </Text>
    </InlineStack>
  )
  return (
    <div className={styles.panel} data-verification={verificationId}>
      <div className={styles.media}>
        {replaced && saved && (
          <div className={styles.flag}>
            <Badge tone="info">{t('newer')}</Badge>
          </div>
        )}
        {media}
      </div>
      <BlockStack gap="300">
        <Text as="h4" variant="headingSm">
          {saved ? t('checkTitle') : t('receipt')}
        </Text>
        {row(
          t('checkAmount'),
          <bdi>{money(deposit.requestedAmountMinor)}</bdi>,
          true
        )}
        {receipt &&
          row(t('receivedAt'), <bdi>{formatTime(receipt.receivedAt)}</bdi>)}
        {!canceled &&
          deposit.dueAt &&
          row(t('dueBy'), <bdi>{formatTime(deposit.dueAt)}</bdi>)}
        {saved && deposit.state === 'receipt_received' && (
          <Box paddingBlockStart="100">
            <Text as="p" variant="bodySm" tone="caution">
              {t('nextReview', {
                amount: money(deposit.requestedAmountMinor),
              })}
            </Text>
          </Box>
        )}
        {replaced && saved && (
          <Text as="p" variant="bodySm" tone="subdued">
            {t('replaced')}
          </Text>
        )}
      </BlockStack>
    </div>
  )
}

type Alert = {
  tone: 'info' | 'warning' | 'critical'
  title?: string
  body: ReactNode
}

function alertFor(
  deposit: DepositDetail,
  order: EmbeddedDepositOrder,
  problem: DepositDecisionError | null,
  t: ReturnType<typeof useTranslations<'deposits.details'>>,
  money: (minor: number | null | undefined) => string
): Alert | null {
  if (problem === 'conflict') return { tone: 'warning', body: t('conflict') }
  if (problem === 'readOnly') return { tone: 'critical', body: t('readOnly') }
  if (problem === 'gone') return { tone: 'warning', body: t('gone') }
  if (problem === 'generic')
    return { tone: 'critical', body: t('decisionFailed') }
  if (order.canceled && deposit.allowedActions.includes('mark_refund_reviewed'))
    return { tone: 'warning', body: t('refund') }
  if (deposit.handoffState === 'reconciliation_required')
    return { tone: 'warning', body: t.rich('reconciliation', { ltr }) }
  if (deposit.syncState === 'failed' || deposit.handoffState === 'edit_failed')
    return { tone: 'critical', body: t.rich('syncFailed', { ltr }) }
  if (deposit.handoffState === 'review_required')
    return { tone: 'warning', body: t.rich('stale', { ltr }) }
  if (deposit.handoffState === 'manual_required')
    return {
      tone: 'warning',
      title: t('handoffTitle'),
      body: t('handoffBody', { amount: money(deposit.codToCollectMinor) }),
    }
  if (deposit.state === 'request_failed')
    return {
      tone: 'critical',
      body: t(`failed.${deposit.requestFailure ?? 'send_failed'}`),
    }
  if (deposit.overdueAt && deposit.allowedActions.includes('cancel_overdue'))
    return {
      tone: 'warning',
      body: t('overdue', { time: order.formatTime(deposit.overdueAt) }),
    }
  if (
    deposit.replyOutcome === 'window_closed' ||
    deposit.replyOutcome === 'outside_window'
  )
    return { tone: 'info', body: t('windowClosed') }
  return null
}

/** What happened after the decision, as one quiet line. */
function DoneLine({ deposit }: { deposit: DepositDetail }) {
  const t = useTranslations('deposits.details')
  if (deposit.state === 'waived') return <Line done text={t('waived')} />
  if (deposit.state !== 'received') return null
  if (deposit.handoffState === 'manual_confirmed')
    return <Line done text={t.rich('handoffDone', { ltr })} />
  if (deposit.handoffState === 'ready' && deposit.syncState === 'synced')
    return <Line done text={t.rich('shopifyDone', { ltr })} />
  if (
    deposit.syncState === 'pending' ||
    deposit.handoffState === 'pending' ||
    deposit.handoffState === 'reviewing'
  )
    return <Line text={t.rich('shopifyUpdating', { ltr })} />
  return null
}

function Line({ text, done }: { text: ReactNode; done?: boolean }) {
  return (
    <InlineStack gap="100" blockAlign="center" wrap={false}>
      {done ? (
        <span>
          <Icon source={CheckIcon} tone="success" />
        </span>
      ) : (
        <Spinner size="small" />
      )}
      <Text as="p" variant="bodySm" tone="subdued">
        {text}
      </Text>
    </InlineStack>
  )
}

/**
 * The deposit part of the order details modal (Shopify Admin): an alert,
 * Order total − Deposit = COD to collect, the receipt beside what to check,
 * and the decisions the server allows, each confirmed with its amount and
 * consequence. A conflict refreshes the deposit and asks the merchant to
 * review it before choosing again.
 */
export function useEmbeddedDepositModal(
  order: EmbeddedDepositOrder | null,
  hasDeposit: boolean
): EmbeddedDepositModal {
  const t = useTranslations('deposits.details')
  const td = useTranslations('deposits.dialogs')
  const verificationId = order?.verificationId ?? ''
  const query = useDeposit(hasDeposit && order ? verificationId : null)
  const deposit = query.data
  const { decide, deciding } = useDepositDecision(verificationId)
  const [mode, setMode] = useState<Mode>({ kind: 'details' })
  const [problem, setProblem] = useState<DepositDecisionError | null>(null)
  const [handoffChecked, setHandoffChecked] = useState(false)
  const [firstReceipt, setFirstReceipt] = useState<string | null>(null)
  const receiptId =
    deposit?.receipt?.state === 'saved' ? deposit.receipt.id : null
  const link = useReceiptLink(verificationId, receiptId)
  const isPdf = deposit?.receipt?.contentType === 'application/pdf'
  const { state: linkState, load: loadLink, clear: clearLink } = link

  // A new order, or the modal closed: forget the step, the problem and the
  // first receipt seen, while rendering, so no stale step paints first.
  const [shownFor, setShownFor] = useState(verificationId)
  if (shownFor !== verificationId) {
    setShownFor(verificationId)
    setMode({ kind: 'details' })
    setProblem(null)
    setHandoffChecked(false)
    setFirstReceipt(null)
  }
  // The receipt the merchant saw first: a later one is flagged as newer.
  if (receiptId && firstReceipt === null && shownFor === verificationId)
    setFirstReceipt(receiptId)

  // The signed link belongs to one order; drop it when the order changes.
  useEffect(() => clearLink, [verificationId, clearLink])

  // The image is fetched once the details show it; a PDF waits for a click.
  useEffect(() => {
    if (receiptId && !isPdf) void loadLink()
  }, [isPdf, loadLink, receiptId])

  const money = useMoney(deposit?.currency ?? 'EGP')

  if (!order || !hasDeposit)
    return { active: false, body: null, exclusive: false }
  if (!deposit)
    return {
      active: true,
      exclusive: false,
      body: query.isError ? (
        <Banner tone="critical">
          <p>{t('loadFailed')}</p>
        </Banner>
      ) : (
        <SkeletonBodyText lines={6} />
      ),
    }

  const replaced =
    firstReceipt !== null && receiptId !== null && firstReceipt !== receiptId
  const alert = alertFor(deposit, order, problem, t, money)
  const stage = depositMoneyStage(deposit, order.canceled)
  const footer = depositFooter(deposit)
  const imageUrl = linkState.status === 'ready' ? linkState.url : null

  const run = async (action: DepositAction) => {
    const outcome = await decide(action, deposit.revision)
    if (outcome.ok) {
      setProblem(null)
      setMode({ kind: 'details' })
      setHandoffChecked(false)
      return
    }
    setProblem(outcome.error)
    if (outcome.error !== 'generic') setMode({ kind: 'details' })
  }
  const choose = (action: DepositAction) => {
    setProblem(null)
    if (needsConfirmation(action)) setMode({ kind: 'confirm', action })
    else void run(action)
  }
  const downloadPdf = async () => {
    if (!receiptId) return
    await loadLink()
  }

  const label = (action: DepositAction) => t(`actions.${action}`)

  // The full-size receipt.
  if (mode.kind === 'receipt' && imageUrl)
    return {
      active: true,
      exclusive: true,
      title: t('receipt'),
      body: (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={t('receiptAlt')}
          className={styles.fullImage}
          referrerPolicy="no-referrer"
        />
      ),
      secondaryActions: [
        { content: t('back'), onAction: () => setMode({ kind: 'details' }) },
      ],
    }

  // A confirm step: title, amount and consequence, then the decision.
  if (mode.kind === 'confirm') {
    const action = mode.action
    const cod = money(deposit.codToCollectMinor)
    const total = money(deposit.orderTotalMinor ?? order.orderTotalMinor)
    const amount = money(deposit.requestedAmountMinor)
    const projected = money(
      (deposit.orderTotalMinor ?? order.orderTotalMinor ?? 0) -
        deposit.requestedAmountMinor
    )
    const copy: Record<DepositAction, { title: string; body: ReactNode }> = {
      received: {
        title: td('acceptTitle', { amount }),
        body: td('acceptBody', { cod: projected }),
      },
      reject: { title: td('rejectTitle'), body: td('rejectBody') },
      waive: { title: td('waiveTitle'), body: td('waiveBody', { total }) },
      cancel_overdue: {
        title: td('cancelTitle', { order: order.orderLabel }),
        body: td('cancelBody'),
      },
      confirm_handoff: {
        title: t('handoffTitle'),
        body: (
          <BlockStack gap="300">
            <Text as="p">{t('handoffBody', { amount: cod })}</Text>
            <Checkbox
              label={td('handoffCheck', { amount: cod })}
              checked={handoffChecked}
              onChange={setHandoffChecked}
            />
          </BlockStack>
        ),
      },
      mark_refund_reviewed: {
        title: td('refundTitle'),
        body: td('refundBody'),
      },
      retry_sync: { title: label('retry_sync'), body: null },
      review_balance: { title: label('review_balance'), body: null },
    }
    return {
      active: true,
      exclusive: true,
      title: copy[action].title,
      body: (
        <BlockStack gap="300">
          {problem === 'generic' && (
            <Banner tone="critical">
              <p>{t('decisionFailed')}</p>
            </Banner>
          )}
          {typeof copy[action].body === 'string' ? (
            <Text as="p">{copy[action].body}</Text>
          ) : (
            copy[action].body
          )}
        </BlockStack>
      ),
      primaryAction: {
        content: td(`confirm.${action}`),
        destructive: action === 'cancel_overdue',
        loading: deciding === action,
        disabled: action === 'confirm_handoff' && !handoffChecked,
        onAction: () => void run(action),
      },
      secondaryActions: [
        {
          content: action === 'cancel_overdue' ? td('keep') : t('back'),
          disabled: deciding !== null,
          onAction: () => {
            setProblem(null)
            setMode({ kind: 'details' })
          },
        },
      ],
    }
  }

  const body = (
    <BlockStack gap="400">
      {alert && (
        <Banner tone={alert.tone} title={alert.title}>
          <p>{alert.body}</p>
        </Banner>
      )}
      {stage !== 'hidden' && (
        <MoneyStrip
          deposit={deposit}
          stage={stage}
          orderTotalMinor={order.orderTotalMinor}
        />
      )}
      <DoneLine deposit={deposit} />
      {(stage === 'pending' || (stage === 'hidden' && deposit.receipt)) && (
        <ReceiptPanel
          deposit={deposit}
          verificationId={verificationId}
          canceled={order.canceled}
          replaced={replaced}
          formatTime={order.formatTime}
          onViewFull={() => setMode({ kind: 'receipt' })}
          imageUrl={imageUrl}
          linkState={linkState.status}
          onDownload={() => void downloadPdf()}
        />
      )}
      {isPdf && imageUrl && (
        <Text as="p" variant="bodySm">
          <a href={imageUrl} target="_blank" rel="noopener noreferrer">
            {t('openPdf')}
          </a>
        </Text>
      )}
    </BlockStack>
  )

  if (!order.canWrite || deposit.allowedActions.length === 0)
    return {
      active: true,
      deposit,
      exclusive: false,
      body,
      footer: !order.canWrite ? (
        <Text as="p" variant="bodySm" tone="subdued">
          {t('viewer')}
        </Text>
      ) : undefined,
    }

  return {
    active: true,
    deposit,
    exclusive: false,
    body,
    primaryAction: footer.primary
      ? {
          content: label(footer.primary),
          destructive: footer.primary === 'cancel_overdue',
          loading: deciding === footer.primary,
          onAction: () => choose(footer.primary as DepositAction),
        }
      : undefined,
    secondaryActions: footer.secondary.map((action) => ({
      content: label(action),
      loading: deciding === action,
      onAction: () => choose(action),
    })),
    footer: footer.plain ? (
      <Button
        variant="plain"
        onClick={() => choose(footer.plain as DepositAction)}
      >
        {label(footer.plain)}
      </Button>
    ) : undefined,
  }
}
