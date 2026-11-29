'use client'

import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'
import { StickyCta, focusCls } from '../parts'

export const TOTAL_STEPS = 5

const SHELL_COPY_EN: Record<string, string> = {
  'Nhà bạn có bao nhiêu người ăn?': 'How many people in your household?',
  'Người lớn tính 1 suất, trẻ em 0,5 suất mỗi bữa.': 'Adults count as 1 serving, kids as 0.5 per meal.',
  'Lịch nấu ăn trong tuần': 'Weekly cooking schedule',
  'Chọn những bữa và ngày bạn muốn tự nấu ở nhà.': 'Pick the meals and days you want to cook at home.',
  'Khẩu vị & dị ứng thực phẩm': 'Taste & food allergies',
  'Dị ứng bị chặn tuyệt đối. Món không thích sẽ được hạn chế.': 'Allergies are hard-blocked. Dislikes are avoided.',
  'Đồ đang có sẵn ở nhà': 'What’s already in your pantry',
  'Savory ưu tiên món tận dụng đồ có sẵn để bạn đỡ tốn tiền.': 'Savory prioritizes pantry items to lower your grocery bill.',
  'Thiết bị bếp & ngân sách tuần': 'Kitchen appliances & weekly budget',
  'Savory chỉ gợi ý món nấu được bằng dụng cụ bạn có, trong số tiền bạn đặt.': 'Savory only picks meals compatible with your tools & budget.',
  'Tiếp tục': 'Continue',
  'Hoàn tất & Lên kế hoạch tuần': 'Finish & Generate Weekly Plan',
  'Lưu hồ sơ & lên lại thực đơn': 'Save Profile & Regenerate Plan',
}

interface ShellProps {
  step: number
  title: string
  subtitle: string
  children: ReactNode
  ctaLabel: string
  onNext?: () => void
  onBack?: () => void
  onSkip?: () => void
  ctaDisabled?: boolean
  ctaHint?: ReactNode
  focus?: string
}

export function OnboardingShell({ step, title, subtitle, children, ctaLabel, onNext, onBack, onSkip, ctaDisabled, ctaHint, focus }: ShellProps) {
  const { lang, t } = useLang()
  const shownTitle = lang === 'en' ? (SHELL_COPY_EN[title] ?? title) : title
  const shownSub = lang === 'en' ? (SHELL_COPY_EN[subtitle] ?? subtitle) : subtitle
  const shownCta = lang === 'en' ? (SHELL_COPY_EN[ctaLabel] ?? ctaLabel) : ctaLabel

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="flex items-center justify-center pt-3 pb-1">
        <Logo className="h-[20px]" />
      </div>
      <div className="flex items-center gap-3 px-5 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('Quay lại', 'Back')}
          className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-card', !onBack && 'invisible')}
        >
          <ChevronLeft size={18} strokeWidth={1.8} />
        </button>
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step + 1} aria-label={t('Tiến độ khai báo', 'Setup progress')}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span className={cn('block h-full rounded-full bg-terra transition-all duration-500', i <= step ? 'w-full' : 'w-0')} />
            </span>
          ))}
        </div>
        {onSkip ? (
          <button type="button" onClick={onSkip} className="h-9 shrink-0 rounded-full bg-white px-3.5 text-[13px] font-medium shadow-card">
            {t('Bỏ qua', 'Skip')}
          </button>
        ) : (
          <span className="tabular w-9 shrink-0 text-right text-[13px] text-muted">
            {step + 1}/{TOTAL_STEPS}
          </span>
        )}
      </div>
      <div key={step} className="animate-fade-up px-5 pt-6">
        <p className="text-[13px] font-medium tracking-wide text-terra uppercase">
          {t('Bước', 'Step')} {step + 1}/{TOTAL_STEPS}
        </p>
        <h1 className="mt-1.5 text-[27px] leading-[1.16] font-semibold tracking-[-0.03em]">{shownTitle}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{shownSub}</p>
      </div>
      <div className="flex-1 px-5 pt-6 pb-2">{children}</div>
      <StickyCta>
        {ctaHint && <div className="mb-2.5 text-center text-[13px] text-muted">{ctaHint}</div>}
        <Button block size="lg" variant="dark" onClick={onNext} disabled={ctaDisabled} className={focusCls(focus, 'cta')} data-guide="onboarding-cta">
          {shownCta}
        </Button>
      </StickyCta>
    </div>
  )
}

export function SectionLabel({ children, tone = 'muted', aside }: { children: ReactNode; tone?: 'muted' | 'alert' | 'amber'; aside?: ReactNode }) {
  const color = tone === 'alert' ? 'text-alert' : tone === 'amber' ? 'text-amber' : 'text-muted'
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <p className={cn('text-[13px] font-medium tracking-wide uppercase', color)}>{children}</p>
      {aside}
    </div>
  )
}

export function SoftWarning({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="animate-fade-in flex gap-2.5 rounded-[18px] bg-amber-wash px-4 py-3 text-[13px] leading-relaxed text-amber">
      <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
      <p>{children}</p>
    </div>
  )
}
