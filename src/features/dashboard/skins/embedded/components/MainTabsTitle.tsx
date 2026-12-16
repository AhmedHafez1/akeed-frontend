import { Badge, Icon, Text } from '@shopify/polaris'
import { HomeIcon, OrderIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { MAIN_TABS, type MainTabId } from '../../../domain/mainTabs'
import { formatCount } from '../../../lib/orderDisplay'

const TAB_ICONS = { metrics: HomeIcon, confirmations: OrderIcon } as const

interface MainTabsTitleProps {
  active: MainTabId
  onSelect: (tab: MainTabId) => void
  /** Orders waiting on the merchant; shown beside the confirmations link. */
  needsActionCount?: number | null
}

const TAB_BOX =
  'inline-flex min-h-11 items-center gap-2 border-0 border-b-[3px] border-solid px-3 pb-1'

/**
 * The page title and the switch between the two main views in one row: the
 * open view is the heading, over a 3px brand underline; the other is a
 * secondary link of the same size. A count beside "Confirmations" says
 * orders are waiting before the merchant opens it.
 */
export function MainTabsTitle({
  active,
  onSelect,
  needsActionCount,
}: MainTabsTitleProps) {
  const t = useTranslations('dashboard')
  const { locale } = useLocaleInfo()
  const waiting = needsActionCount ?? 0

  return (
    <nav
      aria-label={t('tabs.label')}
      className="-ms-3 flex flex-wrap items-end gap-x-1 gap-y-2"
    >
      {MAIN_TABS.map((id) => {
        const icon = (
          <span aria-hidden="true" className="inline-flex shrink-0">
            <Icon source={TAB_ICONS[id]} tone="inherit" />
          </span>
        )
        return id === active ? (
          <span
            key={id}
            aria-current="page"
            className={`${TAB_BOX} border-(--brand) text-(--p-color-text)`}
          >
            {icon}
            <Text as="h1" variant="headingLg" fontWeight="semibold">
              {t(`tabs.${id}`)}
            </Text>
          </span>
        ) : (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`${TAB_BOX} cursor-pointer border-transparent bg-transparent text-(--p-color-text-secondary) hover:border-(--p-color-border-hover) hover:text-(--p-color-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--p-color-border-focus)`}
          >
            {icon}
            <Text as="span" variant="headingLg" fontWeight="medium">
              {t(`tabs.${id}`)}
            </Text>
            {id === 'confirmations' && waiting > 0 && (
              <span title={t('confirmations.tabs.needs_action')}>
                <Badge tone="attention">{formatCount(waiting, locale)}</Badge>
                <span className="sr-only">
                  {' '}
                  {t('confirmations.tabs.needs_action')}
                </span>
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
