'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowRight, Check, Copy, Play, RotateCcw } from 'lucide-react'
import { useApp } from '@/state/AppStore'
import { cn, formatMoney } from '@/lib/format'
import { Button } from '@/components/ui'

const PHASES = [
  {
    n: '01',
    title: 'Khai báo gia đình & ngân sách',
    desc: 'Chọn người lớn/trẻ em, dị ứng, tủ lạnh & trần 600.000đ',
    to: '/workspace/onboarding',
    match: ['/workspace/onboarding', '/workspace'],
  },
  {
    n: '02',
    title: 'Savory AI lên thực đơn 7 ngày',
    desc: 'Xem 14–21 bữa vừa ngân sách, đổi món & lý do AI chọn',
    to: '/workspace/plan',
    match: ['/workspace/loading', '/workspace/plan'],
  },
  {
    n: '03',
    title: 'Công thức, đổi khẩu phần & chấm sao',
    desc: 'Lưu/chia sẻ, đổi khẩu phần −/+, góp ý AI khi chấm ≤ 3 sao',
    to: '/workspace/recipe/ga-chien-sa',
    match: ['/workspace/recipes', '/workspace/recipe'],
  },
  {
    n: '04',
    title: 'Giỏ hàng Co.op · GO!, VietQR & Tiết kiệm',
    desc: 'So giá, kiểm chứng URL, quét VietQR & cất tiền dư',
    to: '/workspace/cart',
    match: ['/workspace/cart', '/workspace/pay', '/workspace/wallet'],
  },
]

function getActiveGuide(pathname: string) {
  if (pathname === '/workspace') {
    return {
      badge: 'BƯỚC 1 / 5 · BẮT ĐẦU TẠI ĐÂY',
      role: 'NGƯỜI DÙNG',
      title: 'Đăng nhập nhanh hoặc tạo hồ sơ mới',
      desc: 'Bấm "Dùng thử nhanh" trên điện thoại bên phải hoặc bấm nút dưới để vào thẳng bước khai báo gia đình.',
      cta: 'Bắt đầu khai báo 5 bước →',
      nextTo: '/workspace/onboarding',
    }
  }
  if (pathname.startsWith('/workspace/onboarding')) {
    return {
      badge: 'BƯỚC 2 / 5 · KHAI BÁO NHU CẦU',
      role: 'NGƯỜI DÙNG',
      title: 'Điền 5 bước khẩu vị, tủ lạnh & ngân sách',
      desc: 'Thử chỉnh số người, chọn mục tiêu ăn uống, mở vùng miền ẩm thực và nhập ngân sách tuần bên điện thoại.',
      cta: 'Xem kết quả Thực đơn 7 ngày →',
      nextTo: '/workspace/plan',
    }
  }
  if (pathname.startsWith('/workspace/plan') || pathname.startsWith('/workspace/loading')) {
    return {
      badge: 'BƯỚC 3 / 5 · THỰC ĐƠN SAVORY AI',
      role: 'SAVORY AI',
      title: 'Khám phá thực đơn & mở chi tiết món ăn',
      desc: 'Chạm thử nút "Đổi món" để giữ ngân sách, hoặc mở món "Gà chiên sả" để đổi khẩu phần và chấm sao.',
      cta: 'Mở chi tiết món Gà chiên sả →',
      nextTo: '/workspace/recipe/ga-chien-sa',
    }
  }
  if (pathname.startsWith('/workspace/recipe')) {
    return {
      badge: 'BƯỚC 4 / 5 · CÔNG THỨC & PHẢN HỒI AI',
      role: 'HỌC KHẨU VỊ',
      title: 'Đổi khẩu phần, xem nguồn & chấm ≤ 3 sao',
      desc: 'Bấm nút Lưu/Chia sẻ, đổi tab Nguyên liệu ↔ Cách nấu, và thử chấm ≤ 3 sao để mở khung góp ý cho AI.',
      cta: 'Tạo Giỏ hàng Co.op · GO! →',
      nextTo: '/workspace/cart',
    }
  }
  if (pathname.startsWith('/workspace/cart') || pathname.startsWith('/workspace/pay')) {
    return {
      badge: 'BƯỚC 5 / 5 · SIÊU THỊ & VIETQR',
      role: 'FINTECH',
      title: 'So giá Co.op · GO! & thanh toán VietQR',
      desc: 'Thử bấm icon đường dẫn kiểm chứng giá từng món, bỏ tick đồ có sẵn ở nhà rồi quét VietQR SePay.',
      cta: 'Mở Ví & Sổ tiết kiệm →',
      nextTo: '/workspace/wallet',
    }
  }
  return {
    badge: 'HOÀN TẤT TRẢI NGHIỆM',
    role: 'SỔ TIẾT KIỆM',
    title: 'Chuyển phần dư vào Sổ tiết kiệm!',
    desc: 'Xác nhận chuyển khoản tiền dư tuần này vào sổ tích luỹ cá nhân, hoặc đặt lại để thử kịch bản ngân sách khác.',
    cta: 'Chạy lại từ đầu ↻',
    nextTo: '/workspace/onboarding',
    done: true,
  }
}

export function JumpController({ compact }: { compact?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const { profile, draft, reset, ensureDemo } = useApp()
  const [copied, setCopied] = useState(false)

  const activeIdx = PHASES.findIndex((p) =>
    p.match.some((m) => (m === '/workspace' ? pathname.replace(/\/$/, '') === m : pathname.startsWith(m))),
  )
  const guide = getActiveGuide(pathname)

  const adults = profile?.adults ?? (Number(draft.adults) || 2)
  const children = profile?.children ?? (Number(draft.children) || 0)
  const budget = profile?.weeklyBudget ?? (Number(draft.budget) || 600000)
  const allergies = profile?.allergies?.length ? profile.allergies : draft.allergies

  const handleCopyMobileLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  if (compact) {
    return (
      <div className="flex flex-wrap justify-center gap-1.5 rounded-full bg-white p-1.5 shadow-card">
        {PHASES.map((p, i) => (
          <Link
            key={p.n}
            href={p.to}
            onClick={() => {
              if (i > 0) ensureDemo()
            }}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors',
              i === activeIdx ? 'bg-ink text-white' : 'text-muted hover:text-ink',
            )}
          >
            <span className="tabular opacity-60">{p.n}</span> {p.title.split(' ')[0]}
          </Link>
        ))}
      </div>
    )
  }

  return (
    <div className="w-full max-w-[490px] space-y-4">
      {/* Headline (Velo Screenshot 2 style) */}
      <div>
        <h1 className="text-[36px] leading-[1.12] font-semibold tracking-[-0.03em] text-ink">
          Thử trọn một tuần cùng <span className="text-terra">Savory</span>
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Làm theo bước gợi ý bên dưới hoặc chạm trực tiếp vào màn hình điện thoại bên phải.
        </p>
      </div>

      {/* 3-Column Scenario Context Card */}
      <div className="grid grid-cols-3 gap-3 rounded-[22px] bg-white p-4 shadow-card">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.06em] text-muted uppercase">Gia đình</p>
          <p className="mt-1 text-[13px] font-semibold text-ink">
            {adults} lớn{children > 0 ? ` · ${children} bé` : ''}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.06em] text-muted uppercase">Ngân sách tuần</p>
          <p className="tabular mt-1 text-[13px] font-semibold text-ink">{formatMoney(budget)}</p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.06em] text-muted uppercase">Chặn dị ứng</p>
          <p className="mt-1 truncate text-[13px] font-semibold text-alert">
            {allergies.length > 0 ? allergies.join(', ') : 'Không dị ứng'}
          </p>
        </div>
      </div>

      {/* Active Step Highlight Card */}
      <div
        className={cn(
          'rounded-[24px] p-5 transition-all',
          guide.done
            ? 'bg-herb-wash/80 ring-1 ring-herb/20'
            : 'bg-terra-wash/80 ring-1 ring-terra/20',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.05em] text-white uppercase',
              guide.done ? 'bg-herb' : 'bg-terra',
            )}
          >
            {guide.badge}
          </span>
          <span className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{guide.role}</span>
        </div>

        <h2 className="mt-3 text-[20px] leading-[1.2] font-semibold tracking-[-0.02em] text-ink">
          {guide.title}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{guide.desc}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant={guide.done ? 'dark' : 'primary'}
            size="md"
            onClick={() => {
              if (guide.done) {
                reset()
                router.push('/workspace/onboarding')
              } else {
                ensureDemo()
                router.push(guide.nextTo)
              }
            }}
          >
            {guide.cta}
          </Button>
          {!guide.done && (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-terra-dark">
              <span className="live-dot h-2 w-2 rounded-full bg-terra" />
              Có thể bấm trực tiếp trên điện thoại
            </span>
          )}
        </div>
      </div>

      {/* 4-Phase Journey Jump List */}
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold tracking-[0.07em] text-muted uppercase">Hành trình 4 chặng</span>
          <span className="text-[11px] font-medium tracking-[0.05em] text-muted uppercase">Bấm để nhảy nhanh</span>
        </div>
        <div className="overflow-hidden rounded-[22px] bg-white shadow-card divide-y divide-ink/[0.06]">
          {PHASES.map((p, i) => {
            const isCurrent = i === activeIdx
            const isDone = activeIdx > i
            return (
              <Link
                key={p.n}
                href={p.to}
                onClick={() => {
                  if (i > 0) ensureDemo()
                }}
                className={cn(
                  'relative flex items-center gap-3.5 px-4 py-3 transition-colors',
                  isCurrent ? 'bg-terra-wash/45' : 'hover:bg-cream/60',
                )}
              >
                {isCurrent && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-terra" />}
                <span
                  className={cn(
                    'tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                    isCurrent
                      ? 'bg-terra text-white'
                      : isDone
                        ? 'bg-herb-wash text-herb'
                        : 'bg-cream text-muted',
                  )}
                >
                  {isDone ? <Check size={13} strokeWidth={2.5} /> : p.n}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink">{p.title}</p>
                  <p className="truncate text-[12px] text-muted">{p.desc}</p>
                </div>
                <span
                  className={cn(
                    'shrink-0 text-[10px] font-semibold tracking-[0.06em] uppercase',
                    isCurrent ? 'text-terra' : isDone ? 'text-herb' : 'text-muted/70',
                  )}
                >
                  {isCurrent ? 'ĐANG XEM' : isDone ? '✓ XONG' : 'NHẢY'}
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Footer Utility Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 text-[13px]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyMobileLink}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-ink shadow-card transition-colors hover:bg-cream-deep"
          >
            {copied ? <Check size={13} className="text-herb" /> : <Copy size={13} />}
            {copied ? 'Đã chép link!' : 'Sao chép link'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-muted shadow-card transition-colors hover:text-ink"
          >
            <RotateCcw size={13} /> Đặt lại
          </button>
        </div>

        <Link
          href="/workspace/demo"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-terra hover:underline"
        >
          <Play size={13} className="fill-current" />
          Xem bản Demo tự chạy
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  )
}
