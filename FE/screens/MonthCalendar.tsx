'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Loader2, RefreshCw, X } from 'lucide-react'
import type { MealSlot, PlanMeal, Recipe } from '@/lib/types'
import type { HistoryWeek } from '@/state/AppStore'
import { findRecipe } from '@/data/mock'
import { MoneyText } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trSlot } from '@/lib/i18n/en'
import { cn } from '@/lib/format'

const SLOT_ORDER: MealSlot[] = ['sang', 'trua', 'toi']
/** Màu theo bữa: chấm trên lịch + nhãn trong bảng ngày */
const SLOT_COLOR: Record<MealSlot, { dot: string; pill: string }> = {
  sang: { dot: 'bg-[#f2b84b]', pill: 'bg-[#fdeccb] text-[#8a5a0c]' },
  trua: { dot: 'bg-brand', pill: 'bg-[#ffe1d6] text-[#b3361a]' },
  toi: { dot: 'bg-[#3f7d6e]', pill: 'bg-[#d8ece6] text-[#2c6457]' },
}
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const DAY_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
const DAY_LONG_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const iso = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (isoDate: string, n: number) => {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}

interface DayEntry {
  week: HistoryWeek
  dayIdx: number
  meals: PlanMeal[]
}

/** Gom bữa theo ngày thật (YYYY-MM-DD) từ các tuần đã lên thực đơn. Tuần đang dùng lấy bản mới nhất trong app. */
function indexByDate(weeks: HistoryWeek[]): Map<string, DayEntry> {
  const map = new Map<string, DayEntry>()
  for (const w of weeks) {
    for (let d = 0; d < 7; d++) {
      const meals = w.plan.meals.filter((m) => m.day === d).sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot))
      if (meals.length) map.set(addDays(w.weekStart, d), { week: w, dayIdx: d, meals })
    }
  }
  return map
}

export function MonthCalendarScreen({
  weeks,
  todayIso,
  loading,
  onBack,
  onOpenRecipe,
  onOpenDay,
  onSwapDay,
}: {
  weeks: HistoryWeek[]
  todayIso: string
  loading: boolean
  onBack: () => void
  onOpenRecipe: (id: string) => void
  /** Mở bảng ngày: tải chi tiết món của tuần đó nếu cần */
  onOpenDay: (weekId: string) => void
  onSwapDay: (dayIdx: number) => Promise<number>
}) {
  const { lang, t } = useLang()
  const [month, setMonth] = useState(() => todayIso.slice(0, 7))
  const [selected, setSelected] = useState<string | null>(null)
  const byDate = useMemo(() => indexByDate(weeks), [weeks])

  const [y, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const lead = (first.getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const shiftMonth = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1))
    setMonth(iso(d).slice(0, 7))
  }
  const monthLabel = lang === 'en' ? first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : `Tháng ${m}, ${y}`

  const entry = selected ? byDate.get(selected) : undefined
  if (selected && entry) {
    return (
      <DayView
        date={selected}
        entry={entry}
        onClose={() => setSelected(null)}
        onOpenRecipe={onOpenRecipe}
        onSwapDay={entry.week.active ? onSwapDay : undefined}
      />
    )
  }

  return (
    <div className="px-5 pt-3 pb-8">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} aria-label={t('Về Thực đơn', 'Back to plan')} className="flex h-11 w-11 items-center justify-center rounded-full bg-white">
          <ChevronLeft size={20} strokeWidth={2} />
        </button>
        <p className="text-[15px] font-semibold">{t('Lịch thực đơn', 'Meal calendar')}</p>
        <span className="w-11" />
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button type="button" onClick={() => shiftMonth(-1)} aria-label={t('Tháng trước', 'Previous month')} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h1 className="text-[20px] font-bold tracking-[-0.02em] capitalize">{monthLabel}</h1>
        <button type="button" onClick={() => shiftMonth(1)} aria-label={t('Tháng sau', 'Next month')} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white">
          <ChevronRight size={18} strokeWidth={2.2} />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-7 text-center text-[12px] font-semibold">
        {(lang === 'en' ? WEEKDAYS_EN : WEEKDAYS).map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-2 text-center">
        {Array.from({ length: lead }).map((_, i) => (
          <span key={`l${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, '0')}`
          const e = byDate.get(date)
          const isToday = date === todayIso
          const slots = e ? SLOT_ORDER.filter((s) => e.meals.some((x) => x.slot === s)) : []
          return (
            <button
              key={date}
              type="button"
              disabled={!e}
              onClick={() => {
                if (!e) return
                setSelected(date)
                onOpenDay(e.week.id)
              }}
              className="flex h-12 flex-col items-center justify-center rounded-[14px] transition-colors enabled:hover:bg-white"
              aria-label={`${i + 1}${e ? ` · ${e.meals.length} ${t('bữa', 'meals')}` : ''}`}
            >
              <span
                className={cn(
                  'tabular flex h-8 w-8 items-center justify-center rounded-full text-[14px] font-semibold',
                  isToday ? 'bg-brand text-white' : e ? 'text-ink' : 'text-ink/35',
                )}
              >
                {i + 1}
              </span>
              <span className="mt-0.5 flex h-[5px] gap-[3px]">
                {slots.map((s) => (
                  <i key={s} className={cn('h-[5px] w-[5px] rounded-full', SLOT_COLOR[s].dot)} />
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex justify-center gap-4 text-[12px]">
        {SLOT_ORDER.map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <i className={cn('h-1.5 w-1.5 rounded-full', SLOT_COLOR[s].dot)} /> {trSlot(s, lang)}
          </span>
        ))}
      </div>
      {loading && (
        <p className="mt-6 flex items-center justify-center gap-2 text-[13px]">
          <Loader2 size={15} className="animate-spin" /> {t('Đang tải các tuần trước…', 'Loading past weeks…')}
        </p>
      )}
      {!loading && weeks.length === 0 && <p className="mt-6 text-center text-[13px]">{t('Chưa có thực đơn nào.', 'No meal plans yet.')}</p>}
    </div>
  )
}

function DayView({
  date,
  entry,
  onClose,
  onOpenRecipe,
  onSwapDay,
}: {
  date: string
  entry: DayEntry
  onClose: () => void
  onOpenRecipe: (id: string) => void
  onSwapDay?: (dayIdx: number) => Promise<number>
}) {
  const { lang, t } = useLang()
  const [swapping, setSwapping] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => setNotice(''), [date])

  const rows = entry.meals.map((m) => ({ meal: m, recipe: findRecipe(m.recipeId) as Recipe | undefined }))
  const kcal = rows.reduce((s, r) => s + r.meal.kcal, 0)
  const protein = rows.reduce((s, r) => s + (r.recipe?.proteinG ?? 0), 0)
  const carbs = rows.reduce((s, r) => s + (r.recipe?.carbsG ?? 0), 0)
  const cost = rows.reduce((s, r) => s + r.meal.cost, 0)
  const [, mm, dd] = date.split('-')
  const title = `${(lang === 'en' ? DAY_LONG_EN : DAY_LONG)[entry.dayIdx]}, ${Number(dd)}/${Number(mm)}`

  return (
    <div className="flex min-h-full flex-col px-5 pt-3 pb-6">
      <div className="flex items-start justify-between gap-3 pt-2">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
          <p className="mt-1 text-[13px]">
            {rows.length} {t('bữa', 'meals')} · {kcal.toLocaleString('vi-VN')} kcal · <MoneyText value={cost} className="font-semibold" />
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('Đóng', 'Close')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
          <X size={18} strokeWidth={2.2} />
        </button>
      </div>

      <ul className="mt-3">
        {rows.map(({ meal, recipe }) => {
          const name = lang === 'en' ? meal.recipeNameEn || recipe?.titleEn || meal.recipeName || recipe?.title : meal.recipeName || recipe?.title
          return (
            <li key={meal.id} className="border-b border-ink/[0.07] last:border-0">
              <button type="button" onClick={() => onOpenRecipe(meal.recipeId)} className="flex w-full items-center gap-3.5 py-3.5 text-left">
                {recipe?.image ? (
                  <img src={recipe.image} alt="" className="h-[62px] w-[62px] shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="h-[62px] w-[62px] shrink-0 rounded-full bg-cream-deep" />
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold', SLOT_COLOR[meal.slot].pill)}>{trSlot(meal.slot, lang)}</span>
                  <span className="mt-1 block truncate text-[15px] font-semibold">{name}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[12.5px]">
                    {meal.kcal} kcal
                    {recipe && (
                      <>
                        {' · '}
                        <Clock size={12} strokeWidth={2} /> {recipe.cookMinutes} {t('phút', 'min')}
                      </>
                    )}
                    {' · '}
                    <MoneyText value={meal.cost} />
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-3 rounded-[20px] bg-white p-4">
        <p className="text-[14px] font-bold">{t('Tổng ngày', 'Day total')}</p>
        <div className="mt-2 grid grid-cols-4 text-center">
          <div>
            <p className="tabular text-[18px] font-bold">{kcal.toLocaleString('vi-VN')}</p>
            <p className="text-[12px]">kcal</p>
          </div>
          <div>
            <p className="tabular text-[18px] font-bold">{Math.round(protein)}g</p>
            <p className="text-[12px]">{t('Đạm', 'Protein')}</p>
          </div>
          <div>
            <p className="tabular text-[18px] font-bold">{Math.round(carbs)}g</p>
            <p className="text-[12px]">{t('Tinh bột', 'Carbs')}</p>
          </div>
          <div>
            <p className="tabular text-[18px] font-bold text-brand-dark">{Math.round(cost / 1000)}k</p>
            <p className="text-[12px]">{t('Chi phí', 'Cost')}</p>
          </div>
        </div>
      </div>

      {notice && <p className="animate-fade-in mt-3 text-center text-[13px] font-medium">{notice}</p>}
      <div className="mt-auto pt-5">
        {onSwapDay ? (
          <button
            type="button"
            disabled={swapping}
            onClick={async () => {
              setSwapping(true)
              setNotice('')
              try {
                const n = await onSwapDay(entry.dayIdx)
                setNotice(
                  n > 0
                    ? t(`Đã đổi ${n} bữa — tổng tuần vẫn trong ngân sách.`, `Swapped ${n} meals — the week stays on budget.`)
                    : t('Chưa có món thay thế phù hợp mà vẫn vừa ngân sách.', 'No replacement fits your budget yet.'),
                )
              } finally {
                setSwapping(false)
              }
            }}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-70"
          >
            <RefreshCw size={17} strokeWidth={2.2} className={cn(swapping && 'animate-spin')} />
            {swapping ? t('Đang đổi…', 'Swapping…') : t('Đổi thực đơn ngày này', 'Swap this day’s menu')}
          </button>
        ) : (
          <p className="text-center text-[13px]">{t('Tuần đã qua — chỉ xem lại.', 'Past week — view only.')}</p>
        )}
        <button type="button" onClick={onClose} className="mt-2 h-11 w-full text-[14px] font-semibold text-brand">
          {t('Đóng', 'Close')}
        </button>
      </div>
    </div>
  )
}
