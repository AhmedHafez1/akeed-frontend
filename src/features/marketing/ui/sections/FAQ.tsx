'use client'

import { ArrowRight, MessagesSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { faqs } from '@/features/marketing/config/site'
import { trackMarketingEvent } from '@/features/marketing/domain/marketingEvents'
import { getPublicPriceValues } from '@/features/marketing/domain/publicPrices'
import { LandingSectionHeading } from '@/features/marketing/ui/components/LandingSectionHeading'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import { createAkeedWhatsAppUrl } from '@/shared/lib/whatsapp'
import { Container } from '@/shared/ui/container'
import { DocsLink } from '@/shared/ui/docs-links'
import { Section } from '@/shared/ui/section'
import { FaqList } from './faq/FaqList'

function FAQ() {
  const t = useTranslations('faq')
  const tWhatsApp = useTranslations('whatsapp_button')
  const { locale, isRTL } = useLocaleInfo()
  const expanded = useRef(new Set<string>())
  const prices = getPublicPriceValues(locale)

  const items = faqs.map(({ key }) => ({
    key,
    question: t(`${key}.question`),
    answer: t(`${key}.answer`, prices),
  }))

  const reportExpanded = (key: string) => {
    if (expanded.current.has(key)) return
    expanded.current.add(key)
    trackMarketingEvent('faq_question_expanded', { question: key })
  }

  return (
    <Section
      id="faq"
      className="px-4 [--muted-foreground:var(--ink-muted)] sm:px-6 lg:px-10"
    >
      <Container className="max-w-6xl">
        <LandingSectionHeading
          align="center"
          eyebrow={t('section_title')}
          title={t('main_title')}
          description={t('section_description')}
          isRTL={isRTL}
        />

        <div className="mx-auto max-w-3xl">
          <FaqList items={items} onExpand={reportExpanded} />

          <p className="mt-5 text-center">
            <DocsLink
              article="generalFaq"
              onClick={() => trackMarketingEvent('faq_full_page_clicked')}
              className="text-primary focus-visible:ring-ring inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-[0.9375rem] font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
            >
              {t('view_all')}
              <ArrowRight
                aria-hidden="true"
                className="size-4 rtl:-scale-x-100"
              />
            </DocsLink>
          </p>

          <div className="border-border mx-auto mt-8 flex max-w-xs flex-col items-center border-t pt-8 text-center">
            <MessagesSquare
              aria-hidden="true"
              className="text-primary size-7"
            />
            <h3 className="text-foreground mt-3 text-lg leading-(--leading-title) font-bold">
              {t('support_title')}
            </h3>
            <p className="text-muted-foreground mt-1 text-sm leading-(--leading-body) text-pretty">
              {t('support_body')}
            </p>
            <a
              href={createAkeedWhatsAppUrl(tWhatsApp('message'))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackMarketingEvent('faq_support_clicked')}
              className="border-input bg-card text-foreground rounded-control hover:border-primary hover:bg-primary-subtle hover:text-primary-subtle-foreground focus-visible:ring-ring mt-4 inline-flex min-h-11 items-center justify-center border px-6 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              {t('support_cta')}
            </a>
          </div>
        </div>
      </Container>
    </Section>
  )
}

export default FAQ
