'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'
import GhostFibers from './GhostFibers'

/**
 * 1. BlurText — inspired by https://reactbits.dev/text-animations/blur-text
 * Smoothly unblurs words into crisp focus with subtle vertical glide.
 */
export function BlurText({
  text,
  delay = 85,
  className,
}: {
  text: string
  delay?: number
  className?: string
}) {
  const [shown, setShown] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.1 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const words = text.split(' ')
  return (
    <span ref={ref} className={cn('inline-block', className)}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          style={{
            transitionDelay: `${idx * delay}ms`,
            filter: shown ? 'blur(0px)' : 'blur(10px)',
            opacity: shown ? 1 : 0,
            transform: shown ? 'translate3d(0,0,0)' : 'translate3d(0,14px,0)',
          }}
          className="inline-block transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] will-change-[transform,opacity,filter]"
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  )
}

/**
 * 2. CountUp — inspired by https://reactbits.dev/text-animations/count-up
 * Smoothly rolls numbers up on scroll into view with Vietnamese thousand separators.
 */
export function CountUp({
  to,
  from = 0,
  duration = 1300,
  prefix = '',
  suffix = '',
  separator = '.',
  className,
}: {
  to: number
  from?: number
  duration?: number
  prefix?: string
  suffix?: string
  separator?: string
  className?: string
}) {
  const [val, setVal] = useState(from)
  const [started, setStarted] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true)
          io.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!started) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setVal(to)
      return
    }
    let raf = 0
    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setVal(Math.round(from + (to - from) * eased))
      if (progress < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [started, from, to, duration])

  const formatted = separator
    ? String(val).replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    : String(val)

  return (
    <span ref={ref} className={cn('tabular', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/**
 * 3. Magnet — inspired by https://reactbits.dev/animations/magnet
 * Subtle physical magnetic pull toward cursor for primary CTA pills.
 */
export function Magnet({
  children,
  padding = 56,
  magnetStrength = 4,
  className,
}: {
  children: ReactNode
  padding?: number
  magnetStrength?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const onMove = (e: MouseEvent) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      if (Math.abs(dx) < rect.width / 2 + padding && Math.abs(dy) < rect.height / 2 + padding) {
        setActive(true)
        setOffset({ x: dx / magnetStrength, y: dy / magnetStrength })
      } else if (active) {
        setActive(false)
        setOffset({ x: 0, y: 0 })
      }
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [padding, magnetStrength, active])

  return (
    <div ref={ref} className={cn('inline-block', className)}>
      <div
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
          transition: active ? 'transform 0.25s ease-out' : 'transform 0.5s cubic-bezier(0.2,0.8,0.2,1)',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * 4. TiltedCard — inspired by https://reactbits.dev/components/tilted-card
 * Restrained 3D perspective tilt + warm glare for Hero food photography cards.
 */
export function TiltedCard({
  children,
  maxTilt = 7,
  className,
}: {
  children: ReactNode
  maxTilt?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg)')
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * maxTilt * 2
    const ry = (px - 0.5) * maxTilt * 2
    setTransform(`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.015,1.015,1.015)`)
    setGlare({ x: px * 100, y: py * 100, opacity: 1 })
  }

  const handleLeave = () => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)')
    setGlare((g) => ({ ...g, opacity: 0 }))
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform,
        transition: 'transform 0.35s cubic-bezier(0.2,0.8,0.2,1)',
        transformStyle: 'preserve-3d',
      }}
      className={cn('relative will-change-transform', className)}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[28px] transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.22), transparent 58%)`,
        }}
      />
    </div>
  )
}

/**
 * 5. SpotlightCard — inspired by https://reactbits.dev/components/spotlight-card
 * Cursor-tracking soft radial light + edge glow for dark Savory Intelligence cards.
 */
export function SpotlightCard({
  children,
  spotlightColor = 'rgba(232, 76, 43, 0.24)',
  className,
}: {
  children: ReactNode
  spotlightColor?: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [opacity, setOpacity] = useState(0)

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn('relative overflow-hidden', className)}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px transition-opacity duration-500"
        style={{
          opacity,
          background: `radial-gradient(320px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

/**
 * 6. AuroraBackdrop — inspired by https://reactbits.dev/backgrounds/aurora
 * Calm, slow-drifting culinary aurora ribbons for the dark Savory AI band.
 */
export function AuroraBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute -top-40 -left-24 h-[460px] w-[620px] rounded-full opacity-30 blur-[120px]"
        style={{
          background: 'radial-gradient(circle, #e84c2b 0%, transparent 70%)',
          animation: 'aurora-drift-1 14s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute -top-24 right-[-10%] h-[420px] w-[580px] rounded-full opacity-25 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)',
          animation: 'aurora-drift-2 18s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute -bottom-44 left-1/3 h-[420px] w-[560px] rounded-full opacity-25 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, #15803d 0%, transparent 70%)',
          animation: 'aurora-drift-1 16s ease-in-out infinite alternate-reverse',
        }}
      />
      <style>{`
        @keyframes aurora-drift-1 {
          0% { transform: translate3d(0, 0, 0) scale(1); }
          100% { transform: translate3d(60px, 30px, 0) scale(1.12); }
        }
        @keyframes aurora-drift-2 {
          0% { transform: translate3d(0, 0, 0) scale(1.05); }
          100% { transform: translate3d(-55px, 35px, 0) scale(0.95); }
        }
      `}</style>
    </div>
  )
}

/**
 * 7. ScrollReveal — Tactile spring pop-up entrance (scale + rise) when scrolling into view
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 32,
  className,
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1)' : `translate3d(0, ${y}px, 0) scale(0.92)`,
        transitionProperty: 'transform, opacity',
        transitionDuration: '640ms, 420ms',
        transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1), ease-out',
        transitionDelay: `${delay}ms, ${delay}ms`,
      }}
      className={cn('will-change-[transform,opacity]', className)}
    >
      {children}
    </div>
  )
}

/**
 * 8. ScrollProgressBar — Thin terracotta scroll progress bar pinned to top of Landing Page
 */
export function ScrollProgressBar() {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const max = doc.scrollHeight - doc.clientHeight
      setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed top-0 left-0 right-0 z-[60] h-[2.5px] bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-terra via-[#f59e0b] to-herb transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

const ROUTE_LABELS: Array<{ match: (p: string) => boolean; title: string; titleEn: string; sub: string; subEn: string; pathLabel: string }> = [
  { match: (p) => p === '/', title: 'Trang chủ Savory', titleEn: 'Savory Home', sub: 'Trợ lý bữa ăn AI & kiểm soát ngân sách tuần', subEn: 'AI Meal Planner & Weekly Budget Control', pathLabel: '/HOME' },
  { match: (p) => p.startsWith('/workspace/demo'), title: 'Demo tự chạy 8 bước', titleEn: '8-Step Auto Demo', sub: 'Trình diễn đồng bộ từ khẩu vị đến sổ tiết kiệm', subEn: 'Synchronized walkthrough from kitchen to savings', pathLabel: '/WORKSPACE/DEMO' },
  { match: (p) => p.startsWith('/workspace/onboarding'), title: 'Khai báo gia đình', titleEn: 'Family Setup', sub: '5 bước khẩu vị, dị ứng, tủ lạnh & ngân sách', subEn: '5 steps for taste, allergies, pantry & budget', pathLabel: '/WORKSPACE/ONBOARDING' },
  { match: (p) => p.startsWith('/workspace/plan'), title: 'Thực đơn 7 ngày', titleEn: '7-Day Meal Plan', sub: 'Kế hoạch bữa ăn Savory AI vừa ngân sách', subEn: 'Savory AI meals tailored to your budget', pathLabel: '/WORKSPACE/PLAN' },
  { match: (p) => p.startsWith('/workspace/recipes'), title: 'Kho công thức', titleEn: 'Recipe Library', sub: 'Thư viện hơn 200 món Việt chuẩn hoá', subEn: '200+ normalized Vietnamese recipes', pathLabel: '/WORKSPACE/RECIPES' },
  { match: (p) => p.startsWith('/workspace/recipe/'), title: 'Chi tiết món ăn', titleEn: 'Recipe Details', sub: 'Định lượng nguyên liệu & hướng dẫn nấu', subEn: 'Scaled ingredients & step-by-step guide', pathLabel: '/WORKSPACE/RECIPE' },
  { match: (p) => p.startsWith('/workspace/cart'), title: 'Giỏ hàng 4 siêu thị', titleEn: '4-Chain Grocery Cart', sub: 'So giá trực tiếp BHX · GO! · Co.op · WinMart', subEn: 'Live price comparison across 4 chains', pathLabel: '/WORKSPACE/CART' },
  { match: (p) => p.startsWith('/workspace/pay/'), title: 'Thanh toán VietQR', titleEn: 'VietQR Checkout', sub: 'Đối soát tự động qua SePay & lưu sổ tiết kiệm', subEn: 'Automated SePay verification & savings sync', pathLabel: '/WORKSPACE/PAY' },
  { match: (p) => p.startsWith('/workspace/wallet'), title: 'Ví & Sổ tiết kiệm', titleEn: 'Wallet & Savings', sub: 'Sổ cái ngân sách tuần phi lưu ký', subEn: 'Non-custodial weekly budget & savings ledger', pathLabel: '/WORKSPACE/WALLET' },
  { match: (p) => p.startsWith('/workspace/profile'), title: 'Tài khoản & Hồ sơ', titleEn: 'Account & Profile', sub: 'Quản lý tài khoản, khẩu vị & quyền riêng tư', subEn: 'Manage account, taste profile & privacy', pathLabel: '/WORKSPACE/PROFILE' },
  { match: (p) => p === '/workspace', title: 'Ứng dụng Savory', titleEn: 'Savory App', sub: 'Đăng nhập & quản lý bữa ăn gia đình', subEn: 'Sign in & manage your weekly meals', pathLabel: '/WORKSPACE' },
]

function getRouteGroup(p: string): 'landing' | 'demo' | 'interactive' {
  if (p === '/') return 'landing'
  if (p.startsWith('/workspace/demo')) return 'demo'
  return 'interactive'
}

const PRELOAD_EVENT = 'savory:preload'

/** Trigger the full-screen Velo-style 0–100 preloader manually (e.g. clicking Logo on Home) */
export function triggerRoutePreload(onCovered?: () => void, targetPath?: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(PRELOAD_EVENT, { detail: { onCovered, targetPath } }))
}

/** Navigate programmatically to another top-level page behind the Velo-style preloader (zero flash) */
export function navigateWithPreload(href: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(PRELOAD_EVENT, { detail: { href } }))
}

/**
 * 9. RoutePreloader — Velo-style editorial full-screen preloader with bottom hairline bar & big tabular 00–100 counter.
 * Intercepts top-level route links BEFORE Next.js swaps pages so the new page NEVER flashes before the preloader.
 * Updates DOM refs directly at 60/120fps (zero React re-renders per frame) for ultra-smooth motion.
 */
export function RoutePreloader() {
  const { lang } = useLang()
  const pathname = usePathname()
  const router = useRouter()
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname

  const barRef = useRef<HTMLDivElement>(null)
  const numRef = useRef<HTMLSpanElement>(null)
  const runIdRef = useRef(0)
  const timersRef = useRef<{ raf: number; r1: number; r2: number; nav: number; hold: number; hide: number }>({
    raf: 0,
    r1: 0,
    r2: 0,
    nav: 0,
    hold: 0,
    hide: 0,
  })

  const [mounted, setMounted] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'entering' | 'active' | 'exiting'>('idle')
  const [displayPath, setDisplayPath] = useState(pathname)

  useEffect(() => {
    setMounted(true)
    // Pre-warm Next.js route bundles so switching behind the preloader never stalls the main thread
    router.prefetch('/')
    router.prefetch('/workspace/demo')
    router.prefetch('/workspace/onboarding')
    router.prefetch('/workspace')
  }, [router])

  const clearAllTimers = () => {
    const t = timersRef.current
    cancelAnimationFrame(t.raf)
    cancelAnimationFrame(t.r1)
    cancelAnimationFrame(t.r2)
    window.clearTimeout(t.nav)
    window.clearTimeout(t.hold)
    window.clearTimeout(t.hide)
  }

  const startPreload = (targetPath: string, onCovered?: () => void) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      onCovered?.()
      return
    }

    clearAllTimers()
    const myRun = ++runIdRef.current
    setDisplayPath(targetPath)
    if (barRef.current) barRef.current.style.transform = 'scaleX(0)'
    if (numRef.current) numRef.current.textContent = '00'
    setPhase('entering')

    const t = timersRef.current
    // Promote offscreen-bottom state first, then trigger pure GPU fly-in on next paint
    t.r1 = requestAnimationFrame(() => {
      t.r2 = requestAnimationFrame(() => {
        if (runIdRef.current !== myRun) return
        setPhase('active')
      })
    })

    // Switch Next.js route ONLY after the fly-in curtain has completely covered the viewport
    if (onCovered) {
      t.nav = window.setTimeout(() => {
        if (runIdRef.current !== myRun) return
        onCovered()
      }, 560)
    }

    // Use a dt-clamped accumulator so any brief React/Next.js route mount behind the curtain
    // NEVER causes the bar or 00 -> 100 counter to jump or stutter.
    const duration = 1850
    let elapsed = 0
    let lastNow = 0
    let started = false
    const startAfter = performance.now() + 260

    const tick = (now: number) => {
      if (runIdRef.current !== myRun) return
      if (!started) {
        if (now < startAfter) {
          t.raf = requestAnimationFrame(tick)
          return
        }
        started = true
        lastNow = now
      }

      const dt = Math.min(28, Math.max(0, now - lastNow))
      lastNow = now
      elapsed = Math.min(duration, elapsed + dt)

      const p = elapsed / duration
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
          if (runIdRef.current !== myRun) return
          setPhase('exiting')
          t.hide = window.setTimeout(() => {
            if (runIdRef.current !== myRun) return
            setPhase('idle')
          }, 680)
        }, 220)
      }
    }

    t.raf = requestAnimationFrame(tick)
  }

  // 1. Intercept internal <a>/<Link> clicks BEFORE Next.js navigates (eliminates subpage flash & ensures Logo always preloads)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      if (anchor.hasAttribute('download')) return

      const rawHref = anchor.getAttribute('href')
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return

      let url: URL
      try {
        url = new URL(anchor.href, window.location.origin)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return

      const currentPath = pathnameRef.current
      const destPath = url.pathname
      const destHref = `${url.pathname}${url.search}${url.hash}`

      const currentGroup = getRouteGroup(currentPath)
      const nextGroup = getRouteGroup(destPath)

      // Preload when crossing top-level experiences (Landing ↔ Demo ↔ Interactive) OR returning to Home ('/')
      const shouldPreload = currentGroup !== nextGroup || destPath === '/'
      if (!shouldPreload) return

      e.preventDefault()
      e.stopPropagation()

      startPreload(destPath, () => {
        if (destPath === currentPath && !url.search) {
          window.history.replaceState(null, '', '/')
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        } else {
          router.push(destHref)
        }
      })
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  // 2. Listen for manual / programmatic preload triggers
  useEffect(() => {
    const onManual = (e: Event) => {
      const detail = (e as CustomEvent<{ onCovered?: () => void; href?: string; targetPath?: string }>).detail
      if (detail?.href) {
        const destPath = detail.href.split(/[?#]/)[0] || '/'
        startPreload(destPath, () => router.push(detail.href!))
      } else {
        startPreload(detail?.targetPath ?? pathnameRef.current, detail?.onCovered)
      }
    }
    window.addEventListener(PRELOAD_EVENT, onManual)
    return () => {
      window.removeEventListener(PRELOAD_EVENT, onManual)
      clearAllTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  if (!mounted) return null

  const meta = ROUTE_LABELS.find((r) => r.match(displayPath)) ?? {
    title: 'Savory',
    titleEn: 'Savory',
    sub: 'Đang chuẩn bị không gian của bạn...',
    subEn: 'Preparing your Savory workspace...',
    pathLabel: displayPath.toUpperCase() || '/HOME',
  }

  const isIdle = phase === 'idle'
  const isActive = phase === 'active'

  return (
    <div
      aria-live="polite"
      aria-hidden={isIdle}
      className={cn(
        'fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-cream will-change-transform',
        // Keep GPU layer permanently promoted offscreen below (avoid visibility toggle hitch in Firefox)
        phase === 'idle' && 'pointer-events-none translate-y-[102%] opacity-0 transition-none',
        phase === 'entering' && 'pointer-events-auto translate-y-[102%] opacity-100 transition-none',
        phase === 'active' &&
          'pointer-events-auto translate-y-0 opacity-100 transition-transform duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
        phase === 'exiting' &&
          'pointer-events-none -translate-y-[102%] opacity-100 transition-transform duration-[640ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
      )}
    >
      {/* Warm Savory ambient washes (cream + soft peach + gentle herb mint) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 15% 15%, rgba(252, 217, 197, 0.55) 0%, transparent 70%), radial-gradient(55% 50% at 88% 35%, rgba(232, 76, 43, 0.14) 0%, transparent 72%), radial-gradient(50% 45% at 25% 92%, rgba(21, 128, 61, 0.1) 0%, transparent 70%)',
        }}
      />

      {/* Lightweight GPU-tuned GhostFibers (dpr=1, 2 layers, 38 threads = ~12x lighter for silky 60fps in Firefox) */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-500',
          isActive ? 'opacity-85' : 'opacity-0',
        )}
      >
        <GhostFibers
          glowColor="#E84C2B"
          secondaryColor="#D97706"
          lineColor="#9A3412"
          gradient="depth"
          layers={2}
          twist={1.15}
          threads={38}
          density={0.62}
          particles={0.25}
          fiberStyle="dots"
          depthOfField={0.85}
          hoverEffect="focus"
          speed={0.55}
          flow={0.42}
          brightness={0.95}
          vignette={0.28}
          grain={0.03}
          dpr={1}
          lightMode
          intro={false}
          paused={!isActive}
          mouseInteraction={isActive}
        />
      </div>

      {/* Top editorial bar: SAVORY • on left, route path on right */}
      <div className="relative z-10 flex items-center justify-between px-7 pt-7 sm:px-12 sm:pt-10">
        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold tracking-[0.06em] text-ink uppercase">
          SAVORY
          <span className="h-1.5 w-1.5 rounded-full bg-terra" />
        </span>
        <span className="font-mono text-[11.5px] font-medium tracking-[0.14em] text-muted uppercase">
          {meta.pathLabel}
        </span>
      </div>

      {/* Middle-left editorial title (Velo style) */}
      <div className="relative z-10 px-7 sm:px-12">
        <div
          className={cn(
            'max-w-[680px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
            phase === 'entering' ? 'opacity-0 translate-y-3' : 'opacity-100 translate-y-0',
          )}
        >
          <h2 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-[50px]">
            {lang === 'en' ? meta.titleEn : meta.title}
          </h2>
          <p className="mt-2.5 text-[14px] text-muted sm:text-[15.5px]">{lang === 'en' ? meta.subEn : meta.sub}</p>
        </div>
      </div>

      {/* Bottom progress bar & big tabular 00–100 counter (Velo signature footer) */}
      <div className="relative z-10 px-7 pb-7 sm:px-12 sm:pb-10">
        <div className="border-t border-ink/[0.08] pt-5">
          <div className="flex items-center gap-6 sm:gap-10">
            <div className="h-[2px] flex-1 overflow-hidden bg-ink/[0.12]">
              <div
                ref={barRef}
                className="h-full w-full origin-left bg-ink will-change-transform"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <span
              ref={numRef}
              className="tabular min-w-[3ch] text-right text-[42px] leading-none font-semibold tracking-[-0.04em] text-ink sm:text-[54px]"
            >
              00
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
