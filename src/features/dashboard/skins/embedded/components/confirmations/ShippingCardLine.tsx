import { Badge, Text } from '@shopify/polaris'
import { DeliveryIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import {
  shippingCellKind,
  shippingCellView,
  type ShippingBadge,
} from '../../../../domain/shippingStatus'
import { useShippingTooltip } from '../../../../domain/useShippingTooltip'
import type { VerificationItem } from '../../../../model/dashboard.model'
import { OrderCardLine } from '../shared/OrderCard'
import { BADGE_TONES } from './confirmationRowView'

/** Shipping results the merchant has to act on; the rest read as plain text. */
const ACTIONABLE: ReadonlySet<ShippingBadge> = new Set<ShippingBadge>([
  'notAvailable',
  'changeAddress',
  'undeliverable',
  'failedToSend',
])

/**
 * A phone card's shipping line: a badge while the merchant has something to
 * do, quiet text once nothing is left, with the detail on hover and to screen
 * readers.
 */
export function ShippingCardLine({
  row,
  timeZone,
}: {
  row: VerificationItem
  timeZone: string
}) {
  const t = useTranslations('dashboard.shipping')
  const view = shippingCellView(row.shipping)
  const requestLabel =
    view?.badge === 'notAvailable' || view?.badge === 'changeAddress'
      ? t(`shopify.${view.badge}`)
      : undefined
  const detail = useShippingTooltip(row.shipping, view, timeZone, requestLabel)
  if (!view) return null
  const text = requestLabel ?? t(`badges.${view.badge}`)
  const isActionable = !view.done && ACTIONABLE.has(view.badge)
  return (
    <OrderCardLine icon={DeliveryIcon} title={detail || undefined} wrap>
      <Text as="span" variant="bodySm" tone="subdued">
        {t('heading')}
        {!isActionable && <span aria-hidden="true"> ·</span>}
      </Text>
      {isActionable ? (
        <Badge tone={BADGE_TONES[shippingCellKind(view)]}>{text}</Badge>
      ) : (
        <Text as="span" variant="bodySm" tone="subdued">
          {text}
        </Text>
      )}
      {detail && detail !== text && <span className="sr-only">{detail}</span>}
    </OrderCardLine>
  )
}
