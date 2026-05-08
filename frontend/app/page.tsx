import './landing-v2.css'

import { LiveTicker } from '@/components/landing-v2/LiveTicker'
import { HeroV2 } from '@/components/landing-v2/Hero'
import { Marquee } from '@/components/landing-v2/Marquee'
import { Bento } from '@/components/landing-v2/Bento'
import { Story } from '@/components/landing-v2/Story'
import { Compare } from '@/components/landing-v2/Compare'
import { BigNumbers } from '@/components/landing-v2/BigNumbers'
import { Pricing } from '@/components/landing-v2/Pricing'
import { FAQ } from '@/components/landing-v2/FAQ'
import { FinalCTA } from '@/components/landing-v2/FinalCTA'
import { Footer } from '@/components/landing-v2/Footer'
import { StructuredData } from '@/components/landing/StructuredData'

export default function HomePage() {
  return (
    <div className="v2">
      <StructuredData />
      <LiveTicker />
      <HeroV2 />
      <Marquee />
      <Story />
      <Bento />
      <Compare />
      <BigNumbers />
      <Pricing />
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  )
}
