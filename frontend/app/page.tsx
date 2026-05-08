import './landing.css'
import { Nav, Hero, Pressure, TrustStrip, VideoTeaser } from '@/components/landing/Hero'
import { DashboardSection, OSFlow } from '@/components/landing/Product'
import { Pillars, Features, HowItWorks, Industries } from '@/components/landing/Features'
import { Compare } from '@/components/landing/Compare'
import { Integrations, Testimonials } from '@/components/landing/Social'
import { ROICalculator, Security, FAQ } from '@/components/landing/Roi'
import { Pricing, Waitlist, Footer } from '@/components/landing/End'
import { StructuredData } from '@/components/landing/StructuredData'

export default function HomePage() {
  return (
    <div className="landing-page">
      <StructuredData />
      <Nav />
      <Hero variant="pergunta" />
      <TrustStrip />
      <Pressure />
      <VideoTeaser />
      <DashboardSection />
      <Pillars />
      <Features />
      <Compare />
      <OSFlow />
      <HowItWorks />
      <Industries />
      <Integrations />
      <Testimonials />
      <ROICalculator />
      <Pricing />
      <Security />
      <FAQ />
      <Waitlist />
      <Footer />
    </div>
  )
}
