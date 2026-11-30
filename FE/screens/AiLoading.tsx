'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { AI_STEPS } from '@/data/mock'
import { Logo } from '@/components/Logo'
import { InfoDot } from '@/components/guide/Guide'
import { useLang } from '@/state/LanguageContext'
import { GEN_STEPS, type GenProgress } from '@/state/AppStore'
import type { PlanStepId } from '@/lib/api/contracts'
import { cn } from '@/lib/format'

const AI_STEPS_EN = [
  { title: 'Reading your family profile', detail: 'Household, goals and allergies' },
  { title: 'Hard-locking allergens', detail: 'Excluding every unsafe dish' },
  { title: 'Balancing weekly nutrition', detail: 'Assembling diverse home-cooked meals' },
  { title: 'Comparing Co.op Online & GO!', detail: 'Real supermarket prices' },
  { title: 'Optimising the weekly budget', detail: 'Staying under your cap' },
]

/** Nhãn cho từng giai đoạn thật mà server báo về. */
const LIVE_STEPS: Record<PlanStepId, { vi: string; en: string; subVi: string; subEn: string }> = {
  guard: { vi: 'Đọc hồ sơ & chặn dị ứng', en: 'Profile & allergy guard', subVi: 'Khẩu vị, dị ứng, giá siêu thị', subEn: 'Taste, allergies, store prices' },
  retrieve: { vi: 'Tìm món phù hợp', en: 'Finding matching dishes', subVi: 'Xếp hạng món bằng pgvector', subEn: 'Ranking dishes with pgvector' },
  ai: { vi: 'AI ghép thực đơn 7 ngày', en: 'AI builds the 7-day menu', subVi: 'Cân bằng món, khẩu phần, thời gian nấu', subEn: 'Balancing dishes, portions, cook time' },
  budget: { vi: 'Khoá ngân sách', en: 'Locking the budget', subVi: 'So giá Co.op Online & GO!', subEn: 'Comparing Co.op Online & GO!' },
  save: { vi: 'Lưu thực đơn', en: 'Saving your plan', subVi: 'Vào tài khoản của bạn', subEn: 'To your account' },
}

const sec = (ms: number, lang: string) => {
  const v = (Math.max(0, ms) / 1000).toFixed(1)
  return `${lang === 'en' ? v : v.replace('.', ',')}s`
}
const clock = (ms: number) => {
  const t = Math.max(0, ms)
  const m = Math.floor(t / 60000)
  const s = Math.floor((t % 60000) / 1000)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${Math.floor((t % 1000) / 100)}`
}

/** Vòng xoay với logo Savory ở giữa. */
function Spinner({ finished }: { finished: boolean }) {
  return (
    <div className="relative h-[112px] w-[112px]">
      <svg viewBox="0 0 112 112" className={cn('absolute inset-0 h-full w-full', !finished && 'animate-spin')} style={{ animationDuration: '1.1s' }} aria-hidden>
        <circle cx="56" cy="56" r="51" fill="none" stroke="var(--color-cream-deep)" strokeWidth="7" />
        <circle cx="56" cy="56" r="51" fill="none" stroke="var(--color-brand)" strokeWidth="7" strokeLinecap="round" strokeDasharray={finished ? '321 321' : '110 321'} className="transition-all duration-500" />
      </svg>
      <Logo markOnly className={cn('absolute inset-[26px] h-[60px] w-[60px] rounded-[16px]', finished ? 'animate-pop' : 'gen-breathe')} />
    </div>
  )
}

/**
 * Màn chờ lên thực đơn.
 * - `progress` (app thật): đồng hồ và các bước chạy theo mốc thời gian server báo về.
 *   Bước đang chạy phát sáng; xong thì tối đi kèm số giây; bước kế tiếp sáng lên.
 * - `done` (DemoPlayer): kịch bản tự chạy như cũ.
 */
export function AiLoadingScreen({
  done = 0,
  steps = AI_STEPS,
  mealCount = 14,
  progress,
}: {
  done?: number
  steps?: Array<{ title: string; detail: string }>
  mealCount?: number
  progress?: GenProgress | null
}) {
  const { lang, t } = useLang()
  const [now, setNow] = useState(() => Date.now())
  const running = !!progress && progress.finishedAt === null
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(id)
  }, [running])

  const finished = progress ? progress.finishedAt !== null : done >= steps.length
  const elapsed = progress ? (progress.finishedAt ?? now) - progress.startedAt : 0

  const rows = progress
    ? GEN_STEPS.map((k) => {
        const st = progress.steps[k]
        const label = LIVE_STEPS[k]
        const dur =
          st.status === 'done' && st.startAt !== undefined && st.endAt !== undefined
            ? st.endAt - st.startAt
            : st.status === 'active' && st.startAt !== undefined
              ? now - st.startAt
              : undefined
        return {
          key: k,
          state: st.status,
          title: k === 'ai' ? t(`AI ghép ${mealCount} bữa cho 7 ngày`, `AI builds ${mealCount} meals for 7 days`) : lang === 'en' ? label.en : label.vi,
          detail: lang === 'en' ? label.subEn : label.subVi,
          dur,
        }
      })
    : steps.map((s, i) => ({
        key: s.title,
        state: (i < done ? 'done' : i === done ? 'active' : 'idle') as 'done' | 'active' | 'idle',
        title: lang === 'en' && AI_STEPS_EN[i] ? AI_STEPS_EN[i].title : s.title,
        detail: lang === 'en' && AI_STEPS_EN[i] ? AI_STEPS_EN[i].detail : s.detail,
        dur: undefined as number | undefined,
      }))

  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col overflow-hidden px-5 pt-10 pb-8">
      {/* Nền đổi màu chậm rãi (cam, đào, vàng mơ) trong lúc AI làm việc */}
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700', finished && 'opacity-40')}>
        <span className="gen-blob gen-blob-1" />
        <span className="gen-blob gen-blob-2" />
        <span className="gen-blob gen-blob-3" />
      </div>
      <div className="flex flex-col items-center text-center">
        <Spinner finished={finished} />
        <div className="mt-6 flex items-center justify-center gap-2">
          <h1 className="text-[22px] leading-[1.2] font-bold tracking-[-0.03em] text-ink">
            {finished ? t('Thực đơn đã sẵn sàng', 'Your meal plan is ready') : t('Savory AI đang lên thực đơn', 'Savory AI is building your plan')}
          </h1>
          {progress && <InfoDot topic="ai-steps" />}
        </div>
        {progress ? (
          <p className="tabular mt-1.5 text-[17px] font-bold text-brand-dark" aria-live="off">
            {clock(elapsed)}
          </p>
        ) : (
          <p className="mt-2 max-w-[290px] text-[15px] leading-relaxed text-ink/70">
            {finished
              ? t(`${mealCount} bữa an toàn, vừa túi tiền cho cả tuần.`, `${mealCount} safe, budget-matched meals for the week.`)
              : t('Chỉ mất vài giây — Savory kiểm tra từng nguyên liệu cho bạn.', 'Just a few seconds — verifying every ingredient and price.')}
          </p>
        )}
      </div>
      <ol className="mt-8 space-y-2.5" data-guide="ai-steps">
        {rows.map((r, i) => (
          <li
            key={r.key}
            className={cn(
              'flex items-center gap-3.5 rounded-[20px] bg-white p-4 transition-all duration-500',
              r.state === 'done' && 'opacity-45',
              r.state === 'idle' && 'opacity-60',
              r.state === 'active' && 'gen-glow',
            )}
          >
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-500',
                r.state === 'done' ? 'bg-ink text-white' : r.state === 'active' ? 'bg-brand-wash text-brand' : 'bg-cream-deep text-ink',
              )}
            >
              {r.state === 'done' ? (
                <Check size={16} strokeWidth={2.6} className="animate-pop" />
              ) : r.state === 'active' ? (
                <Loader2 size={16} strokeWidth={2.2} className="animate-spin" />
              ) : (
                <span className="tabular text-[13px] font-semibold">{i + 1}</span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn('block text-[15px] text-ink', r.state === 'active' ? 'font-bold' : 'font-semibold')}>{r.title}</span>
              <span className="block truncate text-[13px] text-ink/65">{r.state === 'active' ? t('Đang chạy…', 'Running…') : r.detail}</span>
            </span>
            {r.dur !== undefined && <span className={cn('tabular shrink-0 text-[13px] font-semibold', r.state === 'active' ? 'text-brand-dark' : 'text-ink')}>{sec(r.dur, lang)}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}
