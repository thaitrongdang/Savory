import { useState } from 'react'
import { CalendarCheck, CalendarPlus, Check, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react'
import type { MealSlot } from '@/lib/types'
import { draftCounts } from '@/lib/draft'
import { cn, formatAmount } from '@/lib/format'
import { MAX_COOK_DAYS, dayNumberOf, dayShortOf, isPickable, normalizeCookDates, thisWeekAll, todayIso } from '@/lib/cookDates'
import { CookDatePicker } from './CookDatePicker'
import { useLang } from '@/state/LanguageContext'
import { IconBadge, type Tone } from '@/components/ui'
import { focusCls } from '../parts'
import { SectionLabel, SoftWarning } from './Shell'
import { toggle, type StepProps } from './types'

const SLOTS: Array<{ id: MealSlot; label: string; labelEn: string; hint: string; hintEn: string; icon: LucideIcon; tone: Tone }> = [
  { id: 'sang', label: 'Bữa sáng', labelEn: 'Breakfast', hint: 'Nhanh gọn ≤ 15 phút', hintEn: 'Quick ≤ 15 mins', icon: Sunrise, tone: 'amber' },
  { id: 'trua', label: 'Bữa trưa', labelEn: 'Lunch', hint: 'Cơm nhà hoặc mang đi', hintEn: 'Home-cooked or lunchbox', icon: Sun, tone: 'terra' },
  { id: 'toi', label: 'Bữa tối', labelEn: 'Dinner', hint: 'Bữa chính cả nhà', hintEn: 'Main family meal', icon: Moon, tone: 'info' },
]

const PRESETS: Array<{ label: string; labelEn: string; days: number[] }> = [
  { label: 'Từ hôm nay', labelEn: 'Remaining', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Ngày thường', labelEn: 'Weekdays', days: [0, 1, 2, 3, 4] },
  { label: 'Cuối tuần', labelEn: 'Weekend', days: [5, 6] },
]

export function ScheduleStep({ draft, update, focus }: StepProps) {
  const { lang, t } = useLang()
  const [picking, setPicking] = useState(false)
  const today = todayIso()
  const week = thisWeekAll()
  const cookDates = normalizeCookDates(draft.cookDates)
  const later = cookDates.filter((d) => !week.includes(d))
  const full = cookDates.length >= MAX_COOK_DAYS
  const setDates = (dates: string[]) => update({ cookDates: normalizeCookDates(dates) })
  const { meals, portions } = draftCounts({ ...draft, cookDates })

  return (
    <div className="space-y-7">
      <div>
        <SectionLabel>{t('Bữa nào cần nấu?', 'Which meals to cook?')}</SectionLabel>
        <div className="space-y-2.5">
          {SLOTS.map((s) => {
            const on = draft.mealSlots.includes(s.id)
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => update({ mealSlots: toggle(draft.mealSlots, s.id) })}
                className={cn('flex w-full items-center gap-3.5 rounded-[22px] bg-white p-3.5 text-left shadow-card transition-all', on && 'ring-2 ring-ink', focusCls(focus, `slot-${s.id}`))}
              >
                <IconBadge icon={s.icon} tone={s.tone} size={44} />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{t(s.label, s.labelEn)}</span>
                  <span className="block text-[12px] text-muted">{t(s.hint, s.hintEn)}</span>
                </span>
                <span className={cn('flex h-6 w-6 items-center justify-center rounded-full border transition-all', on ? 'border-ink bg-ink text-white' : 'border-ink/15')}>
                  {on && <Check size={13} strokeWidth={2.4} className="animate-pop" />}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <SectionLabel
          aside={
            <div className="flex gap-1">
              {PRESETS.map((p) => {
                // Mẫu nhanh áp cho tuần này (từ hôm nay), giữ nguyên các ngày đã chọn ở tuần sau.
                const avail = week.filter((d, i) => p.days.includes(i) && isPickable(d))
                const disabled = avail.length === 0
                const thisWeekPicked = cookDates.filter((d) => week.includes(d))
                const active = !disabled && avail.length === thisWeekPicked.length && avail.every((d) => thisWeekPicked.includes(d))
                return (
                  <button
                    key={p.label}
                    type="button"
                    disabled={disabled}
                    onClick={() => setDates([...avail, ...later].slice(0, MAX_COOK_DAYS))}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-opacity',
                      active ? 'bg-ink text-white' : 'bg-white text-muted shadow-card',
                      disabled && 'cursor-not-allowed opacity-35',
                      focusCls(focus, `preset-${p.label}`),
                    )}
                  >
                    {t(p.label, p.labelEn)}
                  </button>
                )
              })}
            </div>
          }
        >
          {t('Ngày nấu', 'Cooking Days')}
        </SectionLabel>

        <div className="grid grid-cols-7 gap-1.5">
          {week.map((iso) => {
            const past = !isPickable(iso)
            const isToday = iso === today
            const on = cookDates.includes(iso)
            const blocked = !on && full
            return (
              <button
                key={iso}
                type="button"
                disabled={past || blocked}
                aria-pressed={on}
                title={past ? t('Ngày đã qua', 'Past day') : isToday ? t('Hôm nay', 'Today') : undefined}
                onClick={() => setDates(on ? cookDates.filter((d) => d !== iso) : [...cookDates, iso])}
                className={cn(
                  'relative flex aspect-square flex-col items-center justify-center rounded-full transition-all',
                  past
                    ? 'cursor-not-allowed bg-ink/[0.04] text-muted/45 line-through'
                    : on
                      ? 'bg-brand text-white'
                      : blocked
                        ? 'bg-white text-ink/30'
                        : 'bg-white text-ink shadow-card hover:bg-cream-deep',
                  isToday && !on && 'ring-1.5 ring-ink/30',
                )}
              >
                <span className="text-[11px] leading-none font-semibold">{dayShortOf(iso, lang)}</span>
                <span className={cn('tabular mt-0.5 text-[10px] leading-none', on ? 'text-white/80' : 'text-muted/75')}>
                  {String(dayNumberOf(iso)).padStart(2, '0')}
                </span>
                {isToday && <span className={cn('absolute bottom-1 h-1 w-1 rounded-full', on ? 'bg-white' : 'bg-ink')} />}
              </button>
            )
          })}
        </div>

        {/* Thay dòng ghi chú: mở lịch để chọn thêm ngày ở tuần sau (tự do, không cần liên tiếp, tối đa 7). */}
        <div className="mt-3 flex items-center justify-between gap-3 px-1">
          <button
            type="button"
            disabled={full}
            onClick={() => setPicking(true)}
            data-guide="onb-more-days"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-dark disabled:text-ink/30"
          >
            {full ? <CalendarCheck size={17} strokeWidth={2} /> : <CalendarPlus size={17} strokeWidth={2} />}
            {t('Chọn thêm ngày tuần sau', 'Add days next week')}
          </button>
          <span className="shrink-0 text-[12px] text-ink/70">
            {full
              ? t('đã đủ 7 ngày', '7 days picked')
              : later.length
                ? t(`+${later.length} ngày tuần sau`, `+${later.length} next week`)
                : t(`còn thiếu ${MAX_COOK_DAYS - cookDates.length} ngày`, `${MAX_COOK_DAYS - cookDates.length} days left`)}
          </span>
        </div>
        {later.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {later.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDates(cookDates.filter((x) => x !== d))}
                aria-label={t(`Bỏ ngày ${dayNumberOf(d)}`, `Remove day ${dayNumberOf(d)}`)}
                className="rounded-full bg-brand-wash px-2.5 py-1 text-[12px] font-semibold text-brand-dark"
              >
                {dayShortOf(d, lang)} {dayNumberOf(d)}/{Number(d.slice(5, 7))} ×
              </button>
            ))}
          </div>
        )}
        {picking && (
          <CookDatePicker
            value={cookDates}
            onClose={() => setPicking(false)}
            onDone={(dates) => {
              setDates(dates)
              setPicking(false)
            }}
          />
        )}
      </div>

      {meals === 0 ? (
        <SoftWarning>{t('Chọn ít nhất 1 bữa và 1 ngày từ hôm nay trở đi để Savory lên thực đơn.', 'Select at least 1 meal and 1 upcoming day for Savory to plan.')}</SoftWarning>
      ) : (
        <div className="flex items-center justify-between rounded-[22px] bg-ink p-4 text-white">
          <div>
            <p className="text-[12px] text-white/60">{t('Đợt nấu này', 'This cycle')}</p>
            <p key={meals} className="tabular animate-fade-in text-[26px] leading-tight font-semibold tracking-[-0.02em]">
              {meals} {t('bữa', 'meals')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[12px] text-white/60">{t('Tổng khẩu phần', 'Total servings')}</p>
            <p key={meals * portions} className="tabular animate-fade-in text-[20px] font-semibold">
              {formatAmount(meals * portions)} {t('suất', 'servings')}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
