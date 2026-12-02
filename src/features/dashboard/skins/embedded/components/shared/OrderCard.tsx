import type { ReactNode } from 'react'
import { Badge, Icon, Text } from '@shopify/polaris'
import { AlertCircleIcon, PersonIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useCustomerRecordView } from '../../../../domain/useCustomerRecordView'
import type { CustomerHistory } from '../../../../model/dashboard.model'
import { isCardControlClick } from '../confirmations/confirmationRowView'
import styles from './OrderCard.module.css'

/*
 * The parts of a phone order card, shared by the confirmations list and the
 * overview's "needs action" list so the two keep the same shape.
 */

/** A white box on the page: a list's toolbar, heading or empty state. */
export function OrderCardBox({ children }: { children: ReactNode }) {
  return <div className={styles.box}>{children}</div>
}

export function OrderCardList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>
}

/**
 * One order. A tap anywhere but a link or button opens its details; keyboard
 * users reach the same details through "…".
 */
export function OrderCard({
  needsAttention = false,
  onOpen,
  children,
}: {
  needsAttention?: boolean
  onOpen: () => void
  children: ReactNode
}) {
  return (
    <li className={styles.card} data-attention={needsAttention || undefined}>
      <div
        className={styles.body}
        onClick={(event) => {
          if (!isCardControlClick(event)) onOpen()
        }}
      >
        {children}
      </div>
    </li>
  )
}

/** Order and amount, then the customer's name and status, then the phone. */
export function OrderCardHead({
  order,
  isTest = false,
  amount,
  isCanceled = false,
  name,
  phone,
  status,
}: {
  order: ReactNode
  isTest?: boolean
  amount: string
  isCanceled?: boolean
  name: string | null
  phone: string
  status: ReactNode
}) {
  const t = useTranslations('dashboard')
  const shownName = name ?? t('confirmations.noName')
  return (
    <>
      <div className={styles.top}>
        <div className={styles.order}>
          <Text as="span" variant="bodyLg" fontWeight="semibold">
            {order}
          </Text>
          {isTest && <Badge tone="info">{t('table.testBadge')}</Badge>}
        </div>
        <div className={styles.amount}>
          <Text
            as="span"
            variant="bodyLg"
            fontWeight="semibold"
            tone={isCanceled ? 'subdued' : undefined}
            textDecorationLine={isCanceled ? 'line-through' : undefined}
          >
            <bdi dir="ltr">{amount}</bdi>
          </Text>
        </div>
      </div>
      <div className={styles.who}>
        <div
          className={styles.name}
          style={{ flexBasis: `min(8.5rem, ${shownName.length + 2}ch)` }}
        >
          <div className={styles.clamp}>
            <Text
              as="span"
              variant="bodyLg"
              fontWeight={name ? 'semibold' : 'regular'}
              tone={name ? undefined : 'subdued'}
            >
              <bdi>{shownName}</bdi>
            </Text>
          </div>
        </div>
        <div className={styles.status}>{status}</div>
      </div>
      <Text as="p" variant="bodyMd">
        <bdi dir="ltr">{phone || t('table.noPhone')}</bdi>
      </Text>
    </>
  )
}

/** A status explanation in the card's quiet text. */
export function OrderCardNote({ children }: { children: string }) {
  return (
    <div className={styles.sentence}>
      <Text as="span" variant="bodySm" tone="subdued">
        {children}
      </Text>
    </div>
  )
}

/** An optional fact with a small icon before it. */
export function OrderCardLine({
  icon,
  iconTone = 'subdued',
  title,
  wrap = false,
  children,
}: {
  icon: typeof PersonIcon
  iconTone?: 'subdued' | 'caution'
  title?: string
  /** Lets a trailing badge drop to the next line. */
  wrap?: boolean
  children: ReactNode
}) {
  return (
    <div className={styles.line} data-wrap={wrap || undefined} title={title}>
      <span aria-hidden="true">
        <Icon source={icon} tone={iconTone} />
      </span>
      {children}
    </div>
  )
}

/**
 * The customer's record: a repeat buyer in quiet text, or one who has left
 * orders unconfirmed in the caution colour. A first order shows nothing.
 */
export function OrderCardHistory({
  history,
}: {
  history: CustomerHistory | null | undefined
}) {
  const view = useCustomerRecordView(history)
  if (!view?.showInList) return null
  const isRisk = view.kind === 'risk'
  const tone = isRisk ? 'caution' : 'subdued'
  return (
    <OrderCardLine
      icon={isRisk ? AlertCircleIcon : PersonIcon}
      iconTone={tone}
      title={view.summary}
    >
      <Text as="span" variant="bodySm" tone={tone}>
        {view.label}
      </Text>
    </OrderCardLine>
  )
}

/** When the order came in, and the card's actions. */
export function OrderCardFooter({
  orderTime,
  orderTimeTitle,
  children,
}: {
  orderTime: string
  orderTimeTitle: string
  children: ReactNode
}) {
  const t = useTranslations('dashboard.confirmations.card')
  return (
    <div className={styles.footer}>
      <div className={styles.time} title={orderTimeTitle || undefined}>
        <Text as="p" variant="bodySm" tone="subdued">
          {t('ordered', { time: orderTime })}
        </Text>
      </div>
      <div className={styles.menu}>{children}</div>
    </div>
  )
}
