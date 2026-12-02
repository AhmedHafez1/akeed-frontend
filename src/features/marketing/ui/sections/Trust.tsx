'use client'

import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useEntrance } from '@/features/marketing/ui/components/useEntrance'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { withLocale } from '@/shared/lib/locale'
import { getShopifyAppStoreListingUrl } from '@/shared/lib/shopify-auth'
import { Container } from '@/shared/ui/container'
import { Section } from '@/shared/ui/section'
import { DataShieldArt } from './trust/art/DataShieldArt'
import { ShopifyBagArt } from './trust/art/ShopifyBagArt'
import { WhatsAppArt } from './trust/art/WhatsAppArt'
import { LanguageFeature } from './trust/LanguageFeature'
import { TrustPillar } from './trust/TrustPillar'

const LINK_CLASS =
  'text-primary focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-8 items-center gap-1.5 rounded-sm text-[0.875rem] font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none md:mt-1'

/**
 * Why a merchant can rely on Akeed: three statements, each backed by something
 * real, then the languages. No cards and no call to action of its own.
 */
function Trust() {
  const t = useTranslations('trust')
  const { locale, isRTL } = useLocaleInfo()
  const { ref, play } = useEntrance<HTMLUListElement>()

  return (
    // The darker muted ink keeps grey text readable, as in How It Works.
    <Section
      id="trust"
      className="relative overflow-hidden px-4 [--muted-foreground:var(--ink-muted)] sm:px-6 lg:px-10"
    >
      <Container className="max-w-6xl">
        <LandingSectionHeading
          align="center"
          eyebrow={t('section_title')}
          title={t('main_title')}
          description={t('description')}
          isRTL={isRTL}
        />

        <div className="mx-auto max-w-md md:max-w-248">
          <ul
            ref={ref}
            data-play={play}
            className="trs grid gap-5 md:grid-cols-3 md:gap-6"
          >
            <TrustPillar
              index={0}
              art={<WhatsAppArt isRTL={isRTL} />}
              title={t('whatsapp.title')}
              description={t('whatsapp.description')}
            />
            <TrustPillar
              index={1}
              art={<ShopifyBagArt />}
              title={t('shopify.title')}
              description={t('shopify.description')}
              link={
                // Reading the listing is not an install click, so it is left
                // out of install tracking; the campaign tags still travel.
                <a
                  href={getShopifyAppStoreListingUrl(locale)}
                  data-install-tracking="off"
                  className={LINK_CLASS}
                  suppressHydrationWarning
                >
                  {t('shopify.link')}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 rtl:-scale-x-100"
                  />
                </a>
              }
            />
            <TrustPillar
              index={2}
              art={<DataShieldArt />}
              title={t('data.title')}
              description={t('data.description')}
              link={
                <Link
                  href={withLocale('/privacy', locale)}
                  className={LINK_CLASS}
                >
                  {t('data.link')}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 rtl:-scale-x-100"
                  />
                </Link>
              }
            />
          </ul>
          <LanguageFeature isRTL={isRTL} />
        </div>
      </Container>
    </Section>
  )
}

export default Trust
