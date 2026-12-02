'use client'

import { useRef } from 'react'
import { StickyMobileCta } from '@/features/marketing/ui/components/StickyMobileCta'
import {
  landingSectionBackgroundClass,
  landingSectionChromeAltClass,
  landingSectionChromeClass,
} from '@/features/marketing/ui/components/LandingPrimitives'
import { Reveal } from '@/features/marketing/ui/components/Reveal'
import Hero from '@/features/marketing/ui/sections/Hero'
import HowItWorks from '@/features/marketing/ui/sections/HowItWorks'
import Outcomes from '@/features/marketing/ui/sections/Outcomes'
import Pricing from '@/features/marketing/ui/sections/Pricing'
import Sources from '@/features/marketing/ui/sections/Sources'
import Trust from '@/features/marketing/ui/sections/Trust'
import FAQ from '@/features/marketing/ui/sections/FAQ'

interface HomePageProps {
  processedOrdersTotal?: number | null
  statsAsOf?: string | null
  activeStoresTotal?: number | null
}

export function HomePage({
  processedOrdersTotal = null,
  statsAsOf = null,
  activeStoresTotal = null,
}: HomePageProps) {
  const ctaRef = useRef<HTMLDivElement>(null)

  return (
    <div className="flex min-h-screen flex-col gap-0">
      <section className={`w-full ${landingSectionBackgroundClass}`}>
        <Hero
          ctaRef={ctaRef}
          processedOrdersTotal={processedOrdersTotal}
          statsAsOf={statsAsOf}
          activeStoresTotal={activeStoresTotal}
        />
      </section>
      <section className={`w-full ${landingSectionChromeAltClass}`}>
        {/* No Reveal: its steps stage their own entrance. */}
        <HowItWorks />
      </section>
      <section className={`w-full ${landingSectionChromeClass}`}>
        {/* No Reveal: the tree stages its own entrance. */}
        <Outcomes />
      </section>
      <section className={`w-full ${landingSectionChromeAltClass}`}>
        {/* No Reveal: the tiles stage their own entrance. */}
        <Sources />
      </section>
      <section className={`w-full ${landingSectionChromeClass}`}>
        {/* No Reveal: the illustrations stage their own entrance. */}
        <Trust />
      </section>
      <section className={`w-full ${landingSectionChromeAltClass}`}>
        <Reveal>
          <Pricing />
        </Reveal>
      </section>
      <section className={`w-full ${landingSectionChromeClass}`}>
        <Reveal>
          <FAQ />
        </Reveal>
      </section>
      <StickyMobileCta ctaRef={ctaRef} />
    </div>
  )
}
