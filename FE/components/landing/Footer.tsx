'use client'

import Link from 'next/link'
import { Lock, ShieldCheck } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui'
import { BlurText, ScrollReveal, triggerRoutePreload } from '@/components/effects/ReactBits'
import { useLang } from '@/state/LanguageContext'
import { PartnerLogoMarquee } from './MarqueeRibbon'

export function Footer() {
  const { lang, t } = useLang()
  return (
    <footer className="pt-14 pb-8 sm:pt-24 sm:pb-10">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-white p-6 shadow-card sm:gap-8 sm:rounded-[32px] sm:p-8 md:flex-row md:items-center lg:p-12">
          <div>
            <h2 className="text-[26px] leading-[1.16] font-semibold tracking-[-0.03em] sm:text-[38px]">
              <BlurText key={lang} text={t('Tuần này nhà mình ăn gì?', "What's for dinner this week?")} delay={55} />
            </h2>
            <p className="mt-2 text-[15px] text-muted sm:text-[17px]">
              {t('Để Savory lo — bạn chỉ việc nấu và tiết kiệm.', 'Let Savory plan it — you just cook and save.')}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
            <Button to="/workspace" block size="lg" variant="primary" className="sm:w-auto">
              {t('Bắt đầu xài app', 'Launch App')}
            </Button>
            <Button to="/workspace/demo" block size="lg" variant="secondary" className="sm:w-auto">
              {t('Xem Demo', 'Watch Demo')}
            </Button>
          </div>
        </div>
        </ScrollReveal>

        <PartnerLogoMarquee label={t('Đồng hành & Cuộc thi', 'Built for & Supported by')} />

        <div className="mt-10 grid gap-7 md:mt-16 md:grid-cols-[1.2fr_1fr_1.4fr] md:gap-10">
          <div>
            <button
              type="button"
              aria-label="Savory"
              onClick={() =>
                triggerRoutePreload(() => {
                  window.history.replaceState(null, '', '/')
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
                })
              }
              className="transition-opacity hover:opacity-80"
            >
              <Logo />
            </button>
            <p className="mt-3 max-w-[300px] text-[14px] leading-relaxed text-muted md:mt-4 md:text-[15px]">
              {t('Trợ lý bữa ăn, đi chợ và tiết kiệm cho gia đình Việt.', 'AI meal planning, smart grocery shopping & weekly savings for families.')}
            </p>
          </div>
          <nav aria-label={t('Liên kết sản phẩm', 'Product links')}>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-ink/70 md:text-[14px] md:normal-case md:tracking-normal md:text-ink">{t('Sản phẩm', 'Product')}</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[14px] text-muted md:mt-4 md:block md:space-y-3 md:text-[15px]">
              <li>
                <Link href="/workspace/demo" className="hover:text-ink">
                  {t('Demo tự chạy', 'Auto Demo')}
                </Link>
              </li>
              <li>
                <Link href="/workspace" className="hover:text-ink">
                  {t('Bắt đầu xài app', 'Launch App')}
                </Link>
              </li>
              <li>
                <a href="#thuc-don" className="hover:text-ink">
                  {t('Thực đơn mẫu', 'Sample Menu')}
                </a>
              </li>
              <li>
                <a href="#savory-ai" className="hover:text-ink">
                  Savory AI
                </a>
              </li>
            </ul>
          </nav>
          <div className="grid gap-3 sm:grid-cols-2 md:block md:space-y-4">
            <div className="flex gap-3 rounded-[18px] bg-white p-3.5 shadow-card md:rounded-none md:bg-transparent md:p-0 md:shadow-none">
              <ShieldCheck size={19} strokeWidth={1.6} className="mt-0.5 shrink-0 text-herb" />
              <p className="text-[13px] leading-relaxed text-muted md:text-[14px]">
                <span className="font-medium text-ink">{t('Không lưu ký tiền.', 'Non-custodial ledger.')}</span>{' '}
                {t(
                  'Savory chỉ theo dõi ngân sách cá nhân. Mọi khoản thanh toán đi thẳng từ ngân hàng của bạn tới siêu thị qua VietQR; sổ tiết kiệm chỉ ghi nhận số liệu.',
                  'Savory never holds your funds. Payments go straight from your bank to the supermarket via VietQR; savings are tracked as a personal ledger.',
                )}
              </p>
            </div>
            <div className="flex gap-3 rounded-[18px] bg-white p-3.5 shadow-card md:rounded-none md:bg-transparent md:p-0 md:shadow-none">
              <Lock size={19} strokeWidth={1.6} className="mt-0.5 shrink-0 text-info" />
              <p className="text-[13px] leading-relaxed text-muted md:text-[14px]">
                <span className="font-medium text-ink">{t('Quyền riêng tư dữ liệu.', 'Data privacy first.')}</span>{' '}
                {t(
                  'Thông tin dị ứng và khẩu vị được mã hoá, chỉ dùng để gợi ý món ăn và không chia sẻ cho bên thứ ba.',
                  'Allergy and taste profiles are encrypted, used solely for meal recommendations, and never shared with third parties.',
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-1.5 border-t border-ink/[0.08] pt-5 text-center text-[12.5px] text-muted sm:mt-14 sm:flex-row sm:pt-6 sm:text-left sm:text-[13px]">
          <span>{t('© 2026 Savory. Bảo lưu mọi quyền.', '© 2026 Savory. All rights reserved.')}</span>
          <span>{t('Dự án dự thi MoMo Tech Contest 2026', 'MoMo Tech Contest 2026 Entry')}</span>
        </div>
      </div>
    </footer>
  )
}
