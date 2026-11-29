'use client'

import { ScrollProgressBar } from '@/components/effects/ReactBits'
import { Nav } from './Nav'
import { Hero } from './Hero'
import { SampleMenu } from './SampleMenu'
import { Journey } from './Journey'
import { Intelligence } from './Intelligence'
import { Footer } from './Footer'

export function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-cream">
      <ScrollProgressBar />
      <Nav />
      <main>
        <Hero />
        <SampleMenu />
        <Journey />
        <Intelligence />
      </main>
      <Footer />
    </div>
  )
}
