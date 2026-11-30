import type { ReactNode, Ref } from 'react'
import { BatteryFull, SignalHigh, Wifi } from 'lucide-react'
import { cn } from '@/lib/format'

const SCREEN_W = 390
const SCREEN_H = 844
const BEZEL = 8
export const DEVICE_W = SCREEN_W + BEZEL * 2
export const DEVICE_H = SCREEN_H + BEZEL * 2

/** Desktop: photoreal iPhone shell scaled to fit. Mobile: plain full-screen surface. */
export function PhoneFrame({ desktop, scale, children }: { desktop: boolean; scale: number; children: ReactNode }) {
  if (!desktop) {
    return <div className="fixed inset-0 flex flex-col overflow-hidden bg-cream pt-[env(safe-area-inset-top)]">{children}</div>
  }
  return (
    <div style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }} className="relative shrink-0">
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: DEVICE_W, height: DEVICE_H, transform: `scale(${scale})` }}>
        {/* side buttons */}
        <span className="absolute top-[170px] -left-[3px] h-[34px] w-[4px] rounded-l-sm bg-[#2a2b29]" />
        <span className="absolute top-[228px] -left-[3px] h-[62px] w-[4px] rounded-l-sm bg-[#2a2b29]" />
        <span className="absolute top-[302px] -left-[3px] h-[62px] w-[4px] rounded-l-sm bg-[#2a2b29]" />
        <span className="absolute top-[250px] -right-[3px] h-[96px] w-[4px] rounded-r-sm bg-[#2a2b29]" />
        <div
          className="relative h-full w-full rounded-[62px] bg-ink p-[8px] shadow-[0_50px_100px_-30px_rgba(25,26,24,0.45),0_30px_60px_-30px_rgba(25,26,24,0.35),inset_0_0_0_1.5px_#3a3b39]"
        >
          {/* clip-path cắt cả các lớp đang chạy hiệu ứng (chuyển trang, màn tải) — overflow-hidden + bo góc
              không cắt được lớp riêng của trình duyệt, làm lộ 2 góc trắng ở đáy. */}
          <div className="relative isolate flex h-full w-full flex-col overflow-hidden rounded-[54px] bg-cream [clip-path:inset(0_round_54px)]">
            <StatusBar />
            {children}
            <span className="pointer-events-none absolute bottom-2 left-1/2 z-50 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-ink/85" />
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusBar() {
  return (
    <div className="relative z-30 flex h-[54px] shrink-0 items-center justify-between bg-cream px-8 pt-1.5">
      <span className="tabular w-[64px] text-center text-[16px] font-semibold tracking-[-0.01em]">9:41</span>
      <span className="absolute top-[11px] left-1/2 h-[36px] w-[124px] -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <SignalHigh size={17} strokeWidth={2.4} />
        <Wifi size={16} strokeWidth={2.4} />
        <BatteryFull size={24} strokeWidth={1.8} />
      </span>
    </div>
  )
}

/** Inner app layout: optional top bar, scrolling content, optional bottom bar. */
export function AppViewport({
  top,
  bottom,
  overlay,
  children,
  scrollRef,
  className,
}: {
  top?: ReactNode
  bottom?: ReactNode
  overlay?: ReactNode
  children: ReactNode
  scrollRef?: Ref<HTMLElement>
  className?: string
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {top}
      {/* translateZ makes this the containing block for `fixed` bottom sheets inside screens */}
      <div className="relative min-h-0 flex-1 [transform:translateZ(0)]">
        <main ref={scrollRef} className={cn('no-scrollbar absolute inset-0 flex flex-col overflow-y-auto overscroll-contain', className)}>
          {children}
        </main>
        {overlay}
      </div>
      {bottom}
    </div>
  )
}
