'use client'

import { useTranslations } from 'next-intl'
import { getStartRouteTarget } from '@/features/marketing/domain/acquisitionPaths'
import { useAcquisition } from '@/features/marketing/domain/useAcquisition'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useEntrance } from '@/features/marketing/ui/components/useEntrance'
import {
  DEFAULT_SIGNUP_SOURCE_ID,
  getStartRoutes,
  SHOPIFY_START_ROUTE_ID,
  type StartRoute,
} from '@/shared/config/commerceSources'
import { cn } from '@/shared/lib/utils'
import { Container } from '@/shared/ui/container'
import { Section } from '@/shared/ui/section'
import { IntegrationTile } from './sources/IntegrationTile'

/** Wide screens give every tile one column, however many routes are on. */
const WIDE_COLUMNS: Record<number, string> = {
  2: 'lg:max-w-2xl lg:grid-cols-2',
  3: 'lg:max-w-4xl lg:grid-cols-3',
  4: 'lg:max-w-none lg:grid-cols-4',
}

interface SourcesProps {
  /** Start routes to show; a switched-off store is not among them. */
  routes?: readonly StartRoute[]
}

/**
 * The ways to start, one tile each, and each tile one link: Shopify to the App
 * Store, the others to the account form with that source chosen. How each is
 * billed is said once, under the tiles.
 */
function Sources({ routes = getStartRoutes() }: SourcesProps) {
  const t = useTranslations('sources')
  const { locale, isRTL } = useAcquisition()
  const { ref, play } = useEntrance<HTMLUListElement>(0.2)

  /** Connected stores share their words: they connect the same way. */
  const copy = (id: string) => {
    const shared =
      id === SHOPIFY_START_ROUTE_ID || id === DEFAULT_SIGNUP_SOURCE_ID
        ? id
        : 'connect'
    return {
      title: t(`${id}.title`),
      description: t(`${shared}.description`),
      cta: t(`${shared}.cta`),
      also: id === DEFAULT_SIGNUP_SOURCE_ID ? t('standalone.also') : undefined,
    }
  }

  const billing = [
    { name: t('shopify.title'), terms: t('billing.shopify') },
    { name: t('billing.others'), terms: t('billing.payAsYouGo') },
  ]

  return (
    // The darker muted ink keeps grey text readable, as in How It Works.
    <Section
      id="sources"
      className="relative overflow-hidden px-4 [--muted-foreground:var(--ink-muted)] sm:px-6 lg:px-10"
    >
      <Container className="max-w-6xl">
        <LandingSectionHeading
          align="center"
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('subtitle')}
          isRTL={isRTL}
        />

        <ul
          ref={ref}
          data-play={play}
          className={cn(
            'int-grid mx-auto grid max-w-136 grid-cols-1 gap-2.5 sm:max-w-176 sm:grid-cols-2 sm:gap-4 lg:gap-5',
            WIDE_COLUMNS[routes.length]
          )}
        >
          {routes.map((route, index) => (
            <IntegrationTile
              key={route.id}
              index={index}
              sourceId={route.id}
              target={getStartRouteTarget(route, locale)}
              {...copy(route.id)}
            />
          ))}
        </ul>

        <dl className="mt-5 flex flex-col items-center gap-1 text-center sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-10">
          {billing.map(({ name, terms }) => (
            <div
              key={name}
              className="text-[0.875rem] leading-(--leading-body)"
            >
              <dt className="text-foreground me-1 inline font-semibold after:content-[':']">
                {name}
              </dt>
              <dd className="text-muted-foreground inline">{terms}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  )
}

export default Sources
