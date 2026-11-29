'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Copy, Database, RotateCcw, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import { useApp } from '@/state/AppStore'
import { useLang } from '@/state/LanguageContext'
import { Button } from '@/components/ui'

const CONFIGURED_APP_URL = process.env.NEXT_PUBLIC_APP_URL?.trim()

export function MobileHandoffCard() {
  const { t } = useLang()
  const router = useRouter()
  const { reset, startEditProfile } = useApp()
  const [mobileUrl, setMobileUrl] = useState(CONFIGURED_APP_URL || 'https://savory.vercel.app/workspace')
  const [copied, setCopied] = useState(false)
  const [resetDone, setResetDone] = useState(false)

  useEffect(() => {
    if (CONFIGURED_APP_URL) {
      setMobileUrl(CONFIGURED_APP_URL)
    } else if (typeof window !== 'undefined') {
      setMobileUrl(`${window.location.origin}/workspace`)
    }
  }, [])

  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&color=191a18&bgcolor=ffffff&data=${encodeURIComponent(mobileUrl)}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(mobileUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      /* ignore clipboard restrictions */
    }
  }

  const handleReset = () => {
    reset()
    setResetDone(true)
    window.setTimeout(() => setResetDone(false), 2200)
  }

  return (
    <aside className="flex w-[360px] shrink-0 flex-col gap-5 xl:w-[390px]">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-terra shadow-card uppercase">
          <Smartphone size={13} strokeWidth={2} />
          {t('Bản chính thức dành cho điện thoại', 'Official mobile app experience')}
        </span>
        <h1 className="mt-4 text-[32px] leading-[1.14] font-semibold tracking-[-0.03em] text-ink">
          {t('Đăng ký & dùng thử ', 'Sign up & try ')}
          <span className="text-terra">Savory</span>
        </h1>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">
          {t(
            'Tạo tài khoản bằng họ tên và Gmail (hoặc Google) ngay trong khung điện thoại bên phải. Mỗi tài khoản có thực đơn, giỏ hàng và sổ tiết kiệm riêng. Muốn xem trên điện thoại thì quét mã QR.',
            'Create an account with your name and Gmail (or Google) right in the phone preview. Every account keeps its own meal plan, cart and savings ledger. Scan the QR to continue on your phone.',
          )}
        </p>
      </div>

      {/* QR Code Card */}
      <div className="rounded-[28px] bg-white p-5 shadow-card">
        <div className="flex items-center gap-5">
          <div className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center overflow-hidden rounded-[20px] border border-ink/[0.08] bg-white p-2 shadow-xs">
            <img
              src={qrSrc}
              alt={t('Mã QR mở ứng dụng Savory trên điện thoại', 'QR code to open Savory on mobile')}
              width={116}
              height={116}
              className="h-full w-full rounded-[10px] object-contain"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <p className="text-[14px] font-semibold text-ink">{t('Mở camera điện thoại', 'Open phone camera')}</p>
            <p className="text-[12.5px] leading-relaxed text-muted">
              {t('Quét mã để vào thẳng màn hình Đăng nhập / Đăng ký full-screen trên di động.', 'Scan to open the full-screen Sign In / Sign Up app on mobile.')}
            </p>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-cream px-3 text-[12px] font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-herb" /> {t('Đã sao chép link', 'Link copied')}
                </>
              ) : (
                <>
                  <Copy size={13} /> {t('Sao chép link', 'Copy link')}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ink/[0.06] pt-3.5 text-[11.5px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Database size={13} className="shrink-0 text-terra" />
            {t('Lưu hồ sơ & ví vào DB', 'Save profile & wallet')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} className="shrink-0 text-herb" />
            {t('Đồng bộ tài khoản riêng', 'Private synced account')}
          </span>
        </div>
      </div>

      {/* Desktop Guest Sandbox Controls */}
      <div className="rounded-[24px] bg-white/80 p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <Sparkles size={13} className="text-terra" />
            {t('Test nhanh trên máy tính', 'Quick desktop sandbox')}
          </span>
          <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-medium text-muted">
            {t('Chế độ khách', 'Guest mode')}
          </span>
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            block
            size="sm"
            variant="primary"
            onClick={() => {
              startEditProfile()
              router.push('/workspace/onboarding')
            }}
          >
            {t('Thử khai báo 5 bước', 'Try 5-step setup')}
          </Button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-cream px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-cream-deep"
          >
            <RotateCcw size={13} />
            {resetDone ? t('Đã đặt lại', 'Reset done') : t('Đặt lại', 'Reset')}
          </button>
        </div>
      </div>
    </aside>
  )
}
