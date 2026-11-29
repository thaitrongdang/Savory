'use client'

import { ArrowRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { recipeById } from '@/data/mock'
import { weeklyPlan } from '@/lib/planner'
import { Badge, Button, MoneyText } from '@/components/ui'
import { BlurText, ScrollReveal } from '@/components/effects/ReactBits'
import { useLang } from '@/state/LanguageContext'
import { DAY_LONG, SLOT_LABEL } from '@/lib/format'
import { MealCard } from '@/screens/parts'

const DAY_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SLOT_EN = { sang: 'Breakfast', trua: 'Lunch', toi: 'Dinner' } as const

export function SampleMenu() {
  const router = useRouter()
  const { lang, t } = useLang()
  const picks = [0, 3, 4, 7, 10, 13].map((i) => weeklyPlan.meals[i])
  return (
    <section id="thuc-don" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-6">
            <div>
              <p className="text-[13px] font-medium tracking-wide text-terra uppercase sm:text-[14px]">{t('Thực đơn mẫu', 'Sample Menu')}</p>
              <h2 className="mt-2.5 max-w-[620px] text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] sm:mt-3 sm:text-[48px]">
                <BlurText key={lang} text={t('Một tuần cơm nhà, gói gọn trong 486.000đ.', 'A full week of home cooking, all within 486,000đ.')} delay={55} />
              </h2>
              <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                <Badge tone="neutral">{t('2 người · Duy trì', '2 people · Maintain')}</Badge>
                <Badge tone="alert">{t('Không tôm, không đậu phộng', 'No shrimp, no peanuts')}</Badge>
                <Badge tone="amber">{t('Không cay', 'Non-spicy')}</Badge>
                <Badge tone="herb">
                  {t('Dư', 'Saved')} <MoneyText value={114000} sign />
                </Badge>
              </div>
            </div>
            <span className="hidden md:inline-flex">
              <Button to="/workspace/plan" variant="dark" trailing={<ArrowRight size={16} strokeWidth={1.8} />}>
                {t('Xem cả 14 bữa', 'View all 14 meals')}
              </Button>
            </span>
          </div>
        </ScrollReveal>

        {/* Dedicated Mobile Horizontal Snap Carousel */}
        <div className="mt-6 md:hidden">
          <div className="mb-2.5 flex items-center justify-between text-[12px] text-muted">
            <span>{t('6 món tiêu biểu trong tuần', '6 highlights from this week')}</span>
            <span className="font-medium text-terra">{t('Vuốt ngang →', 'Swipe →')}</span>
          </div>
          <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {picks.map((m) => (
              <div key={m.id} className="w-[78vw] max-w-[296px] shrink-0 snap-start">
                <MealCard
                  recipe={recipeById(m.recipeId)}
                  label={lang === 'en' ? SLOT_EN[m.slot] : SLOT_LABEL[m.slot]}
                  cost={m.cost}
                  className="rounded-[22px]"
                  onClick={() => router.push(`/workspace/recipe/${m.recipeId}`)}
                />
                <p className="mt-2 px-1 text-[13px] font-medium text-muted">{lang === 'en' ? DAY_EN[m.day] : DAY_LONG[m.day]}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Button to="/workspace/plan" block variant="dark" trailing={<ArrowRight size={16} strokeWidth={1.8} />}>
              {t('Xem cả 14 bữa', 'View all 14 meals')}
            </Button>
          </div>
        </div>

        {/* Desktop 3-Column Grid */}
        <div className="mt-12 hidden gap-5 md:grid md:grid-cols-2 lg:grid-cols-3">
          {picks.map((m, idx) => (
            <ScrollReveal key={m.id} delay={idx * 75}>
              <MealCard
                recipe={recipeById(m.recipeId)}
                label={lang === 'en' ? SLOT_EN[m.slot] : SLOT_LABEL[m.slot]}
                cost={m.cost}
                className="rounded-[24px]"
                onClick={() => router.push(`/workspace/recipe/${m.recipeId}`)}
              />
              <p className="mt-3 px-1 text-[14px] text-muted">{lang === 'en' ? DAY_EN[m.day] : DAY_LONG[m.day]}</p>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
