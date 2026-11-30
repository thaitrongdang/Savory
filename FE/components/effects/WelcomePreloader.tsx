'use client'

import { useEffect, useRef, useState } from 'react'
import { Great_Vibes } from 'next/font/google'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

/** Chữ viết tay nét thanh, đuôi sắc — vẽ lên canvas rồi tách thành hạt. */
const script = Great_Vibes({ weight: '400', subsets: ['latin'], display: 'block' })

/** Chỉ chào một lần mỗi phiên trình duyệt: chuyển trang, đăng nhập, quay về từ Google không chiếu lại. */
const SEEN_KEY = 'savory:welcomed'

const PALETTE = ['#FFFFFF', '#FAF6F0', '#FAF6F0', '#FDBA8C', '#F5B596', '#E8613E']

interface Particle {
  sx: number
  sy: number
  tx: number
  ty: number
  /** Độ lệch do con trỏ chuột đẩy ra, tự hồi về 0. */
  ox: number
  oy: number
  size: number
  color: string
  /** ms trước khi hạt bắt đầu bay. */
  delay: number
  phase: number
}

const FLY_MS = 1100
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))

/**
 * WelcomePreloader — màn chào lúc mở app: chữ "Savory" viết tay được ghép lại từ hàng nghìn hạt
 * sáng (text particle), rồi hiện slogan "Save and Savory" và kéo màn lên.
 */
export function WelcomePreloader() {
  const { t } = useLang()
  const [phase, setPhase] = useState<'visible' | 'formed' | 'exiting' | 'done'>('visible')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const timers = useRef<number[]>([])
  const rafRef = useRef(0)

  const finish = () => {
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      /* storage disabled */
    }
    timers.current.forEach((id) => window.clearTimeout(id))
    setPhase('exiting')
    document.body.style.overflow = ''
    timers.current.push(window.setTimeout(() => setPhase('done'), 760))
  }

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === '1'
    } catch {
      /* storage disabled */
    }
    const params = new URLSearchParams(window.location.search)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (seen || reduced || params.has('oauth') || params.has('auth_error')) {
      setPhase('done')
      return
    }

    document.body.style.overflow = 'hidden'
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let alive = true
    const mouse = { x: -9999, y: -9999 }
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top
    }
    window.addEventListener('pointermove', onMove)

    const build = (): Particle[] => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Vẽ chữ lên canvas phụ rồi lấy mẫu điểm ảnh làm đích cho từng hạt.
      const fontSize = Math.min(w * 0.3, h * 0.36, 230)
      const off = document.createElement('canvas')
      off.width = w
      off.height = h
      const o = off.getContext('2d')!
      o.fillStyle = '#000'
      o.textAlign = 'center'
      o.textBaseline = 'middle'
      o.font = `${fontSize}px ${script.style.fontFamily}`
      o.fillText('Savory', w / 2, h * 0.44)
      const data = o.getImageData(0, 0, w, h).data
      const gap = 3
      const pts: Particle[] = []
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          if (data[(y * w + x) * 4 + 3] > 140) {
            const angle = Math.random() * Math.PI * 2
            const dist = Math.max(w, h) * (0.4 + Math.random() * 0.5)
            pts.push({
              sx: w / 2 + Math.cos(angle) * dist,
              sy: h * 0.44 + Math.sin(angle) * dist,
              tx: x,
              ty: y,
              ox: 0,
              oy: 0,
              size: Math.random() * 1.2 + 1.3,
              color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
              // Hạt bay vào lần lượt từ trái sang phải, như nét bút đang viết.
              delay: (x / w) * 550 + Math.random() * 220,
              phase: Math.random() * Math.PI * 2,
            })
          }
        }
      }
      return pts
    }

    let particles: Particle[] = []
    let t0 = 0
    // Chạy theo thời gian thực (không theo số khung hình) để máy yếu / tab bị giảm tốc vẫn đúng nhịp.
    const loop = (now: number) => {
      if (!alive) return
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const el = now - t0
      ctx.clearRect(0, 0, w, h)
      for (const p of particles) {
        const k = easeOutExpo(Math.min(1, Math.max(0, (el - p.delay) / FLY_MS)))
        // Hạt đã vào chỗ thì lấp lánh nhẹ; con trỏ chuột đi qua thì bị đẩy ra rồi trôi về.
        const shimmer = k >= 1 ? Math.sin(now / 420 + p.phase) * 0.35 : 0
        let x = p.sx + (p.tx - p.sx) * k + p.ox
        let y = p.sy + (p.ty - p.sy) * k + p.oy + shimmer
        const mx = x - mouse.x
        const my = y - mouse.y
        const md = mx * mx + my * my
        if (k > 0.9 && md < 3600) {
          const f = ((3600 - md) / 3600) * 2.2
          const d = Math.sqrt(md) + 0.01
          p.ox += (mx / d) * f
          p.oy += (my / d) * f
        }
        p.ox *= 0.92
        p.oy *= 0.92
        x = Math.round(x * 2) / 2
        y = Math.round(y * 2) / 2
        ctx.globalAlpha = 0.35 + 0.65 * k
        ctx.fillStyle = p.color
        ctx.fillRect(x, y, p.size, p.size)
      }
      ctx.globalAlpha = 1
      rafRef.current = requestAnimationFrame(loop)
    }

    const start = () => {
      if (!alive) return
      particles = build()
      t0 = performance.now()
      rafRef.current = requestAnimationFrame(loop)
      timers.current.push(window.setTimeout(() => setPhase('formed'), 1700))
      timers.current.push(window.setTimeout(finish, 3300))
    }
    // Chờ font viết tay tải xong mới tách hạt (tối đa 1,2 giây, sau đó dùng font dự phòng).
    Promise.race([
      document.fonts.load(`100px ${script.style.fontFamily}`),
      new Promise((r) => setTimeout(r, 1200)),
    ]).then(start, start)

    const onResize = () => {
      if (particles.length) particles = build().map((p) => ({ ...p, sx: p.tx, sy: p.ty, delay: 0 }))
    }
    window.addEventListener('resize', onResize)

    return () => {
      alive = false
      cancelAnimationFrame(rafRef.current)
      timers.current.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'done') return null
  const formed = phase === 'formed' || phase === 'exiting'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Savory — Save and Savory"
      className={cn(
        'fixed inset-0 z-[120] overflow-hidden bg-[#141110] text-[#FAF6F0] will-change-transform',
        phase === 'exiting'
          ? 'pointer-events-none -translate-y-full transition-transform duration-[740ms] ease-[cubic-bezier(0.76,0,0.24,1)]'
          : 'translate-y-0',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 45% at 50% 44%, rgba(232, 76, 43, 0.2) 0%, rgba(154, 52, 18, 0.08) 45%, transparent 75%)',
        }}
      />

      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-x-0 top-[calc(44%+min(16vw,19vh,135px))] flex flex-col items-center px-6 text-center">
        <span
          className={cn(
            'h-px bg-gradient-to-r from-transparent via-[#FDBA8C]/70 to-transparent transition-all duration-700',
            formed ? 'w-24 opacity-100' : 'w-0 opacity-0',
          )}
        />
        <p
          className={cn(
            'mt-4 text-[13px] font-medium tracking-[0.42em] text-[#FAF6F0]/80 uppercase transition-all delay-150 duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[15px]',
            formed ? 'translate-y-0 opacity-100 blur-0' : 'translate-y-3 opacity-0 blur-[6px]',
          )}
        >
          Save <span className="text-[#FDBA8C]">and</span> Savory
        </p>
      </div>

      <button
        type="button"
        onClick={finish}
        className="absolute right-6 bottom-6 text-[11px] tracking-[0.18em] text-[#FAF6F0]/45 uppercase transition-colors hover:text-[#FAF6F0] sm:right-10 sm:bottom-9"
      >
        {t('Bỏ qua →', 'Skip →')}
      </button>
    </div>
  )
}
