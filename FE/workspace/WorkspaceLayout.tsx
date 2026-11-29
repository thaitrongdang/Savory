'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, Play } from 'lucide-react'
import { AppStoreProvider, useApp } from '@/state/AppStore'
import { defaultProfile } from '@/data/mock'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { Logo } from '@/components/Logo'
import { navigateWithPreload } from '@/components/effects/ReactBits'
import { DEVICE_H, PhoneFrame } from './PhoneFrame'
import { MobileHandoffCard } from './MobileHandoffCard'
import { useMediaQuery, useViewport } from './useMedia'

type Mode = 'demo' | 'interactive'

const WorkspaceCtx = createContext<{ setMode: (m: Mode) => void; replayNonce: number }>({
  setMode: () => {},
  replayNonce: 0,
})
export const useWorkspace = () => useContext(WorkspaceCtx)

/** Nhãn trên khung điện thoại: đang dùng tài khoản nào. */
function AccountBadge() {
  const { t } = useLang()
  const { session } = useApp()
  const label = !session
    ? t('CHƯA ĐĂNG NHẬP', 'SIGNED OUT')
    : session.email === defaultProfile.email
      ? t('TÀI KHOẢN DEMO', 'DEMO ACCOUNT')
      : session.name.toUpperCase()
  return (
    <span className="max-w-[180px] truncate rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.04em] text-muted">
      {label}
    </span>
  )
}

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { t } = useLang()
  const desktop = useMediaQuery('(min-width: 768px)')
  const wide = useMediaQuery('(min-width: 1024px)')
  const { h } = useViewport()
  const pathname = usePathname()
  const [replayNonce, setReplayNonce] = useState(0)

  const isDemo = pathname.startsWith('/workspace/demo')
  const isStandaloneApp = process.env.NEXT_PUBLIC_DEPLOY_MODE === 'app'

  const setMode = (m: Mode) => {
    if (m === 'demo') {
      setReplayNonce((n) => n + 1)
      navigateWithPreload('/workspace/demo')
    } else if (isDemo) {
      navigateWithPreload('/workspace')
    }
  }

  return (
    <AppStoreProvider>
      <WorkspaceCtx.Provider value={{ setMode, replayNonce }}>
        {/* 1. Full-Stage Desktop Auto-Demo Walkthrough */}
        {isDemo && wide ? (
          <div className="min-h-screen bg-cream">{children}</div>
        ) : desktop ? (
          /* 2. Real Savory Webapp — clean centered mobile frame on desktop (no fake demo guide sidebar) */
          <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-cream">
            <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(65%_50%_at_50%_0%,#fff1ed_0%,rgba(250,246,240,0)_65%)]" />

            <header className="relative z-10 mx-auto flex h-[68px] w-full max-w-[1160px] shrink-0 items-center justify-between gap-4 px-6">
              <div className="flex items-center gap-3">
                <Link href="/" className="transition-opacity hover:opacity-80">
                  <Logo />
                </Link>
                <span className="h-4 w-px bg-ink/10" />
                <span className="text-[12px] font-medium text-muted">{t('Ứng dụng Savory', 'Savory App')}</span>
              </div>

              <div className="flex items-center gap-2">
                <LanguageToggle compact />
                {!isStandaloneApp && !isDemo && (
                  <button
                    type="button"
                    onClick={() => setMode('demo')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-ink shadow-card transition-colors hover:bg-cream-deep"
                  >
                    <Play size={13} className="fill-terra text-terra" /> {t('Xem Demo', 'Watch Demo')}
                  </button>
                )}
                {!isStandaloneApp && (
                  <Link
                    href="/"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-ink shadow-card transition-colors hover:bg-cream-deep"
                  >
                    <ArrowLeft size={14} strokeWidth={1.8} /> {t('Trang chủ', 'Home')}
                  </Link>
                )}
              </div>
            </header>

            <main className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 items-center justify-center gap-12 px-6 pb-8 pt-2">
              {wide && (
                <div className="animate-fade-up [animation-delay:60ms]">
                  <MobileHandoffCard />
                </div>
              )}

              <div className="animate-fade-up flex flex-col items-center rounded-[34px] bg-white px-6 pt-4 pb-6 shadow-card [animation-delay:120ms]">
                <div className="mb-3 flex w-full items-center justify-between gap-3 px-1">
                  <span className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
                    <span className="live-dot h-2 w-2 rounded-full bg-herb" />
                    {t('Bản xem trên máy tính', 'Desktop preview')}
                  </span>
                  <AccountBadge />
                </div>
                <PhoneFrame desktop scale={Math.min(0.84, Math.max(0.58, (h - 154) / DEVICE_H))}>
                  <div key={pathname} className="flex min-h-0 flex-1 flex-col animate-fade-up" style={{ animationDuration: '240ms' }}>
                    {children}
                  </div>
                </PhoneFrame>
              </div>
            </main>
          </div>
        ) : (
          /* 3. Real Mobile Device — 100% full-screen native app experience */
          <PhoneFrame desktop={false} scale={1}>
            <div key={pathname} className="flex min-h-0 flex-1 flex-col animate-fade-up" style={{ animationDuration: '240ms' }}>
              {children}
            </div>
          </PhoneFrame>
        )}
      </WorkspaceCtx.Provider>
    </AppStoreProvider>
  )
}
