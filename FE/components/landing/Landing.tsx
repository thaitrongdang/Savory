'use client'

import { useEffect } from 'react'
import { ScrollProgressBar } from '@/components/effects/ReactBits'
import { Nav } from './Nav'
import { Hero } from './Hero'
import { MarqueeRibbon } from './MarqueeRibbon'
import { SampleMenu } from './SampleMenu'
import { Journey } from './Journey'
import { Intelligence } from './Intelligence'
import { Team } from './Team'
import { Footer } from './Footer'

export function Landing() {
  // Enable silky proximity snapping & smooth scroll on Landing Page only
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('landing-smooth-snap')
    return () => {
      html.classList.remove('landing-smooth-snap')
    }
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-clip bg-cream">
      {/* Subtle Velo-style warm terracotta & soft peach ambient gradient wash across the light canvas */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(62% 48% at 12% 18%, rgba(253, 214, 188, 0.42) 0%, rgba(253, 214, 188, 0) 68%), radial-gradient(54% 46% at 88% 28%, rgba(232, 76, 43, 0.085) 0%, rgba(232, 76, 43, 0) 70%), radial-gradient(58% 48% at 22% 72%, rgba(245, 181, 150, 0.24) 0%, rgba(245, 181, 150, 0) 72%), radial-gradient(52% 44% at 82% 86%, rgba(251, 207, 178, 0.34) 0%, rgba(251, 207, 178, 0) 70%)',
        }}
      />
      <div className="relative z-10">
        <ScrollProgressBar />
        <Nav />
        <main>
          <Hero />
          <MarqueeRibbon />
          <SampleMenu />
          <Journey />
          <Intelligence />
          <Team />
        </main>
        <Footer />
      </div>
    </div>
  )
}
