'use client'

import { Check, Loader2 } from 'lucide-react'
import { AI_STEPS } from '@/data/mock'
import { ProgressRing } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

const AI_STEPS_EN = [
  { title: 'Hard-locking allergens', detail: 'Excluding 100% of Shrimp & Peanuts dishes' },
  { title: 'Matching kitchen appliances', detail: 'Filtering recipes for Stove, Rice Cooker, Air Fryer' },
  { title: 'RAG pgvector retrieval', detail: 'Ranking 364 normalized dishes' },
  { title: 'Balancing weekly nutrition', detail: 'Assembling 14 diverse home-cooked meals' },
  { title: 'Locking budget cap ≤ 600,000đ', detail: 'Verified 486,500đ total — 113,500đ surplus' },
]

export function AiLoadingScreen({ done, steps = AI_STEPS, mealCount = 14 }: { done: number; steps?: Array<{ title: string; detail: string }>; mealCount?: number }) {
  const { lang, t } = useLang()
  const finished = done >= steps.length
  return (
    <div className="flex min-h-full flex-1 flex-col px-5 pt-10 pb-8">
      <div className="flex flex-col items-center text-center">
        <ProgressRing value={done / steps.length} size={132} stroke={8} color={finished ? '#15803D' : '#E84C2B'}>
          {finished ? (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-herb-wash text-herb transition-colors duration-500">
              <Check size={26} strokeWidth={2} className="animate-pop" />
            </span>
          ) : (
            <Logo markOnly className="h-12 w-12 animate-pulse rounded-[14px]" />
          )}
        </ProgressRing>
        <h1 className="mt-6 text-[26px] leading-[1.16] font-semibold tracking-[-0.03em]">
          {finished ? t('Thực đơn đã sẵn sàng', 'Your meal plan is ready') : t('Savory AI đang lên thực đơn', 'Savory AI is building your plan')}
        </h1>
        <p className="mt-2 max-w-[290px] text-[15px] leading-relaxed text-muted">
          {finished
            ? t(`${mealCount} bữa an toàn, vừa túi tiền cho cả tuần.`, `${mealCount} safe, budget-matched meals for the week.`)
            : t('Chỉ mất vài giây — Savory kiểm tra từng nguyên liệu cho bạn.', 'Just a few seconds — verifying every ingredient and price.')}
        </p>
      </div>
      <ol className="mt-8 space-y-2.5">
        {steps.map((s, i) => {
          const state = i < done ? 'done' : i === done ? 'active' : 'idle'
          const enStep = AI_STEPS_EN[i]
          return (
            <li
              key={s.title}
              className={cn('flex items-center gap-3.5 rounded-[20px] bg-white p-4 shadow-card transition-all duration-500', state === 'idle' && 'opacity-45')}
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-500',
                  state === 'done' ? 'bg-herb text-white' : state === 'active' ? 'bg-terra-wash text-terra' : 'bg-ink/[0.06] text-muted',
                )}
              >
                {state === 'done' ? (
                  <Check size={16} strokeWidth={2.4} className="animate-pop" />
                ) : state === 'active' ? (
                  <Loader2 size={16} strokeWidth={2} className="animate-spin" />
                ) : (
                  <span className="tabular text-[13px] font-medium">{i + 1}</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{lang === 'en' && enStep ? enStep.title : s.title}</span>
                <span className="block truncate text-[13px] text-muted">{lang === 'en' && enStep ? enStep.detail : s.detail}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
