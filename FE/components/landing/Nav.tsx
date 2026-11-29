'use client'

import Link from 'next/link'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { Play } from 'lucide-react'

export function Nav() {
  const { t } = useLang()
  const LINKS = [
    { href: '#thuc-don', label: t('Thực đơn mẫu', 'Sample Menu') },
    { href: '#cach-hoat-dong', label: t('Cách hoạt động', 'How It Works') },
    { href: '#savory-ai', label: 'Savory AI' },
    { href: '#doi-ngu', label: t('Đội ngũ', 'Team') },
  ]

  return (
    <div className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-4">
      <nav
        aria-label={t('Điều hướng trang chủ', 'Main navigation')}
        className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-2 rounded-full bg-white/80 pr-1.5 pl-3.5 shadow-[0_8px_32px_-12px_rgba(25,26,24,0.18),0_0_0_1px_rgba(25,26,24,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl backdrop-saturate-150 sm:h-16 sm:pr-2 sm:pl-5"
      >
        <Link href="/" aria-label="Savory" className="shrink-0 transition-opacity hover:opacity-80">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-4 py-2 text-[15px] font-medium text-muted transition-colors hover:bg-ink/[0.04] hover:text-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageToggle compact />
          <span className="hidden sm:inline-flex">
            <Button to="/workspace/demo" variant="ghost" icon={<Play size={14} strokeWidth={2} className="fill-current" />}>
              {t('Xem Demo', 'Watch Demo')}
            </Button>
          </span>
          <Link
            href="/workspace"
            className="inline-flex h-9 items-center justify-center rounded-full bg-terra px-3.5 text-[12.5px] font-semibold whitespace-nowrap text-white shadow-[0_6px_16px_-6px_rgba(232,76,43,0.55)] transition-all active:scale-[0.97] hover:bg-terra-dark sm:h-11 sm:px-5 sm:text-[14px]"
          >
            {t('Mở app', 'Launch')}
            <span className="hidden sm:inline">&nbsp;{t('Savory', 'App')}</span>
          </Link>
        </div>
      </nav>
    </div>
  )
}
