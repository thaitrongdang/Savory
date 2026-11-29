'use client'

import { useEffect, useRef, useState } from 'react'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

const SERIF_FONT = "'Cormorant Garamond', 'Playfair Display', Georgia, 'Times New Roman', serif"

/**
 * WelcomePreloader — Artistic editorial welcome splash on first visit / page reload.
 * Features Cormorant Garamond Vietnamese serif typography, masked line reveals,
 * warm studio terracotta glow, 60fps hairline counter, and a cinema curtain lift.
 */
export function WelcomePreloader() {
  const { t } = useLang()
  const [phase, setPhase] = useState<'visible' | 'revealed' | 'exiting' | 'done'>('visible')
  const barRef = useRef<HTMLDivElement>(null)
  const numRef = useRef<HTMLSpanElement>(null)
  const timersRef = useRef<{ raf: number; r1: number; r2: number; hold: number; hide: number }>({
    raf: 0,
    r1: 0,
    r2: 0,
    hold: 0,
    hide: 0,
  })

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setPhase('done')
      return
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const t = timersRef.current
    t.r1 = requestAnimationFrame(() => {
      t.r2 = requestAnimationFrame(() => {
        setPhase('revealed')
      })
    })

    const duration = 2150
    const start = performance.now() + 180

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start)
      const p = Math.min(elapsed / duration, 1)
      // Smooth editorial ease-in-out-cubic curve
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      const val = eased * 100

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${(val / 100).toFixed(4)})`
      }
      if (numRef.current) {
        const rounded = Math.round(val)
        numRef.current.textContent = rounded < 10 ? `0${rounded}` : String(rounded)
      }

      if (p < 1) {
        t.raf = requestAnimationFrame(tick)
      } else {
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)'
        if (numRef.current) numRef.current.textContent = '100'
        t.hold = window.setTimeout(() => {
          setPhase('exiting')
          document.body.style.overflow = prevOverflow
          t.hide = window.setTimeout(() => {
            setPhase('done')
          }, 820)
        }, 260)
      }
    }

    t.raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(t.raf)
      cancelAnimationFrame(t.r1)
      cancelAnimationFrame(t.r2)
      window.clearTimeout(t.hold)
      window.clearTimeout(t.hide)
      document.body.style.overflow = prevOverflow
    }
  }, [])

  const skip = () => {
    const t = timersRef.current
    cancelAnimationFrame(t.raf)
    window.clearTimeout(t.hold)
    window.clearTimeout(t.hide)
    document.body.style.overflow = ''
    setPhase('exiting')
    t.hide = window.setTimeout(() => setPhase('done'), 760)
  }

  if (phase === 'done') return null

  const isRevealed = phase === 'revealed' || phase === 'exiting'

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed inset-0 z-[120] flex flex-col justify-between overflow-hidden bg-[#141110] text-[#FAF6F0] will-change-transform',
        phase === 'exiting'
          ? 'pointer-events-none -translate-y-full transition-transform duration-[780ms] ease-[cubic-bezier(0.76,0,0.24,1)]'
          : 'translate-y-0',
      )}
    >
      {/* Warm culinary studio radial glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(58% 52% at 50% 42%, rgba(232, 76, 43, 0.22) 0%, rgba(154, 52, 18, 0.1) 42%, transparent 74%), radial-gradient(45% 45% at 18% 85%, rgba(253, 186, 140, 0.12) 0%, transparent 70%)',
        }}
      />

      {/* Subtle architectural frame lines */}
      <div aria-hidden className="pointer-events-none absolute inset-3.5 rounded-[20px] border border-[#FAF6F0]/[0.07] sm:inset-8 sm:rounded-[24px]" />

      {/* Top editorial header */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-6 pt-7 sm:px-14 sm:pt-12">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] text-[#FAF6F0]/60 uppercase sm:gap-2 sm:text-[11px] sm:tracking-[0.26em]">
          <span className="h-1.5 w-1.5 rounded-full bg-terra" />
          {t('Bếp Việt Thông Minh', 'Smart Vietnamese Kitchen')}
        </span>
        <span className="font-mono text-[9.5px] tracking-[0.16em] text-[#FAF6F0]/45 uppercase sm:text-[10.5px] sm:tracking-[0.2em]">
          MOMO · 2026
        </span>
      </div>

      {/* Centerpiece — Masked editorial serif choreography */}
      <div className="relative z-10 mx-auto flex max-w-[900px] flex-col items-center px-6 text-center">
        {/* Line 1: Italic editorial welcome */}
        <div className="overflow-hidden py-1">
          <p
            style={{ fontFamily: SERIF_FONT }}
            className={cn(
              'text-[22px] leading-snug font-normal italic tracking-[0.02em] text-[#FDBA8C] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[36px]',
              isRevealed ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0',
            )}
          >
            {t('Chào mừng đến với', 'Welcome to')}
          </p>
        </div>

        {/* Line 2: Monumental Savory serif wordmark */}
        <div className="mt-1 overflow-hidden py-2">
          <h1
            style={{ fontFamily: SERIF_FONT }}
            className={cn(
              'text-[64px] leading-[0.92] font-medium tracking-[-0.02em] text-[#FAF6F0] transition-all delay-[180ms] duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[124px]',
              isRevealed ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0',
            )}
          >
            Savory
            <span className="italic text-terra">.</span>
          </h1>
        </div>

        {/* Delicate horizontal ornament */}
        <div
          className={cn(
            'mt-5 h-px w-14 bg-gradient-to-r from-transparent via-[#FDBA8C]/60 to-transparent transition-all delay-[420ms] duration-700 sm:mt-6 sm:w-16',
            isRevealed ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0',
          )}
        />

        {/* Line 3: Poetic Vietnamese tagline */}
        <div className="mt-4 overflow-hidden sm:mt-5">
          <p
            className={cn(
              'text-[12.5px] font-light tracking-[0.06em] text-[#FAF6F0]/65 transition-all delay-[500ms] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[15.5px] sm:tracking-[0.08em]',
              isRevealed ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0',
            )}
          >
            {t('Ăn ngon mỗi ngày · Đi chợ đúng giá · Dư tiền tiết kiệm', 'Eat well daily · Shop smart · Save every week')}
          </p>
        </div>
      </div>

      {/* Bottom progress hairline & artistic serif counter */}
      <div className="relative z-10 px-6 pb-7 sm:px-14 sm:pb-12">
        <div className="flex items-end justify-between gap-6 border-t border-[#FAF6F0]/[0.1] pt-5">
          <div className="flex flex-1 flex-col gap-2.5">
            <div className="flex items-center justify-between text-[11px] tracking-[0.18em] text-[#FAF6F0]/45 uppercase">
              <span>{t('Đang dọn bàn cho gia đình bạn', 'Setting the table for your family')}</span>
              <button
                type="button"
                onClick={skip}
                className="pointer-events-auto cursor-pointer text-[#FAF6F0]/55 transition-colors hover:text-[#FAF6F0]"
              >
                {t('Bỏ qua →', 'Skip →')}
              </button>
            </div>
            <div className="h-[1.5px] w-full overflow-hidden bg-[#FAF6F0]/[0.14]">
              <div
                ref={barRef}
                className="h-full w-full origin-left bg-gradient-to-r from-[#FDBA8C] via-terra to-[#FAF6F0] will-change-transform"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>

          <span
            ref={numRef}
            style={{ fontFamily: SERIF_FONT }}
            className="tabular min-w-[2.4ch] text-right text-[46px] leading-[0.82] font-normal italic text-[#FAF6F0] sm:text-[62px]"
          >
            00
          </span>
        </div>
      </div>
    </div>
  )
}
