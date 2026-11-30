'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

/** Hiện tối thiểu bấy nhiêu để hiệu ứng kịp chạy một nhịp, kể cả khi màn mới tải tức thì. */
const MIN_MS = 600
/** Chốt an toàn: mạng chậm hay điều hướng bị huỷ thì vẫn tự tắt. */
const MAX_MS = 5000

/**
 * Màn tải nhỏ mỗi lần chuyển màn trong app: logo Savory giữa vòng cung xoay
 * và ba chấm nhún nhảy lần lượt, kiểu màn chờ của các ví điện tử.
 * Bật ngay khi bấm một liên kết trong app, tắt khi màn mới đã hiện (ít nhất ~0,6 giây).
 */
export function TabLoader() {
  const pathname = usePathname()
  const pathRef = useRef(pathname)
  const startedAt = useRef(0)
  const timers = useRef<number[]>([])
  const [visible, setVisible] = useState(false)

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  const show = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    clear()
    startedAt.current = performance.now()
    setVisible(true)
    timers.current.push(window.setTimeout(() => setVisible(false), MAX_MS))
  }
  const hideSoon = () => {
    const left = Math.max(0, MIN_MS - (performance.now() - startedAt.current))
    clear()
    timers.current.push(window.setTimeout(() => setVisible(false), left))
  }

  // Bấm liên kết nội bộ sang màn khác → bật ngay, không chờ trang mới tải xong.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null
      if (!a || (a.target && a.target !== '_self')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || !url.pathname.startsWith('/workspace')) return
      if (url.pathname === pathRef.current || url.pathname.startsWith('/workspace/demo')) return
      show()
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Màn mới đã hiện. Chuyển bằng nút (router.push) thì chưa bật lúc bấm → bật một nhịp ngắn.
  useEffect(() => {
    if (pathRef.current === pathname) return
    pathRef.current = pathname
    if (!visible) show()
    hideSoon()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  if (!visible) return null
  return (
    <div
      role="status"
      aria-label="Đang tải"
      className="animate-fade-in pointer-events-auto absolute inset-0 z-[60] flex items-center justify-center bg-cream/70 backdrop-blur-[3px]"
      style={{ animationDuration: '120ms' }}
    >
      <div className="flex flex-col items-center gap-3.5 rounded-[26px] bg-white px-7 pt-6 pb-5 shadow-[0_18px_40px_-16px_rgba(27,31,28,0.35)]">
        <div className="relative h-[68px] w-[68px]">
          <svg viewBox="0 0 68 68" className="absolute inset-0 h-full w-full animate-spin" style={{ animationDuration: '0.9s' }} aria-hidden>
            <circle cx="34" cy="34" r="31" fill="none" stroke="var(--color-brand-wash)" strokeWidth="4" />
            <circle cx="34" cy="34" r="31" fill="none" stroke="var(--color-brand)" strokeWidth="4" strokeLinecap="round" strokeDasharray="56 200" />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.png" alt="" className="tab-loader-pulse absolute inset-[13px] h-[42px] w-[42px] rounded-[12px]" />
        </div>
        <div className="flex items-center gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="tab-loader-dot h-2 w-2 rounded-full bg-brand" style={{ animationDelay: `${i * 0.13}s` }} />
          ))}
        </div>
      </div>
    </div>
  )
}
