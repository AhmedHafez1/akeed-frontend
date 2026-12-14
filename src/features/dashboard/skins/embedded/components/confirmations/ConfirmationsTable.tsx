import { MessageIndicator } from '@/features/dashboard/components/MessageControls'
import { Badge, IndexTable } from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { isNeedsActionRow } from '../../../../domain/confirmationRowStatus'
import type { VerificationItem } from '../../../../model/dashboard.model'
import { OrderNumberLink } from '../shared/OrderNumberLink'
import { ConfirmationRowActions } from './ConfirmationRowActions'
import {
  AmountText,
  CustomerNameCell,
  DateTimeCell,
  FollowUpCell,
  PhoneCell,
  ShippingCell,
  StatusCell,
  useConfirmationRowView,
  type ConfirmationsListProps,
} from './confirmationRowView'

type RowProps = Omit<ConfirmationsListProps, 'rows' | 'pagination'> & {
  row: VerificationItem
  index: number
  cellClassName: string
}

function ConfirmationsTableRow({
  row,
  index,
  cellClassName,
  timeZone,
  canWrite,
  canRetry,
  actingId,
  handlers,
  showShipping,
}: RowProps) {
  const t = useTranslations('dashboard')
  const view = useConfirmationRowView(row, timeZone)

  return (
    <IndexTable.Row
      id={row.id}
      position={index}
      tone={isNeedsActionRow(row) ? 'warning' : undefined}
    >
      <IndexTable.Cell>
        <div className={cellClassName}>
          <div className="flex items-center gap-2">
            <OrderNumberLink
              orderNumber={row.order_number}
              platform={row.platform}
              externalOrderId={row.external_order_id}
              fallback={view.orderLabel}
            />
            {row.is_test && <Badge tone="info">{t('table.testBadge')}</Badge>}
          </div>
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <DateTimeCell text={view.orderTime} title={view.orderTimeTitle} />
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <CustomerNameCell
            name={view.name}
            history={row.customer_history}
            orderLabel={view.orderLabel}
            onOpen={
              row.optimistic ? undefined : () => handlers.onOpenDetails(row)
            }
          />
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <PhoneCell phone={view.phone} />
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <StatusCell row={row} timeZone={timeZone} />
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <FollowUpCell row={row} timeZone={timeZone} />
        </div>
      </IndexTable.Cell>

      {showShipping && (
        <IndexTable.Cell>
          <div className={cellClassName}>
            <ShippingCell row={row} timeZone={timeZone} />
          </div>
        </IndexTable.Cell>
      )}

      <IndexTable.Cell>
        <div className={cellClassName}>
          <div className="flex justify-center">
            <MessageIndicator row={row} onOpen={handlers.onOpenMessages} />
          </div>
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <AmountText amount={view.amount} isCanceled={view.isCanceled} />
        </div>
      </IndexTable.Cell>

      <IndexTable.Cell>
        <div className={cellClassName}>
          <ConfirmationRowActions
            row={row}
            orderLabel={view.orderLabel}
            canWrite={canWrite}
            canRetry={canRetry}
            isActing={actingId === row.id}
            handlers={handlers}
          />
        </div>
      </IndexTable.Cell>
    </IndexTable.Row>
  )
}

/**
 * The confirmations table: nine one-line columns, needs-action rows tinted
 * amber, and more rows loaded as the page scrolls. Narrow screens get cards.
 */
export function ConfirmationsTable({
  rows,
  ...rowProps
}: ConfirmationsListProps) {
  const t = useTranslations('dashboard')
  const { isRTL } = useLocaleInfo()
  const alignment = isRTL ? ('end' as const) : undefined
  const cellClassName = isRTL ? 'w-full text-right' : 'w-full'

  // The Shipping heading and cell are gated together, so columns never shift.
  const headings = [
    { title: t('confirmations.headings.order'), alignment },
    { title: t('confirmations.headings.orderTime'), alignment },
    { title: t('confirmations.headings.customer'), alignment },
    { title: t('confirmations.headings.phone'), alignment },
    { title: t('confirmations.headings.status'), alignment },
    { title: t('table.headings.followUp'), alignment },
    ...(rowProps.showShipping
      ? [{ title: t('confirmations.headings.shipping'), alignment }]
      : []),
    { title: t('confirmations.headings.messages'), alignment: 'center' },
    { title: t('confirmations.headings.total'), alignment },
    { title: t('confirmations.headings.action'), alignment },
  ] as const

  return (
    <IndexTable
      resourceName={{
        singular: t('confirmations.resource.singular'),
        plural: t('confirmations.resource.plural'),
      }}
      itemCount={rows.length}
      headings={[headings[0], ...headings.slice(1)]}
      selectable={false}
    >
      {rows.map((row, index) => (
        <ConfirmationsTableRow
          key={row.id}
          row={row}
          index={index}
          cellClassName={cellClassName}
          {...rowProps}
        />
      ))}
    </IndexTable>
  )
}
