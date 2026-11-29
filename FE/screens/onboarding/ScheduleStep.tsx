import { Check, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react'
import type { MealSlot } from '@/lib/types'
import { draftCounts } from '@/lib/draft'
import { DAY_SHORT, cn, formatAmount } from '@/lib/format'
import { trDayShort } from '@/lib/i18n/en'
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
  { label: 'Cả tuần', labelEn: 'All week', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Ngày thường', labelEn: 'Weekdays', days: [0, 1, 2, 3, 4] },
  { label: 'Cuối tuần', labelEn: 'Weekend', days: [5, 6] },
]

export function ScheduleStep({ draft, update, focus }: StepProps) {
  const { lang, t } = useLang()
  const { meals, portions } = draftCounts(draft)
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
                const active = p.days.length === draft.cookDays.length && p.days.every((d) => draft.cookDays.includes(d))
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ cookDays: p.days })}
                    className={cn('rounded-full px-2.5 py-1 text-[12px] font-medium', active ? 'bg-ink text-white' : 'bg-white text-muted shadow-card', focusCls(focus, `preset-${p.label}`))}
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
          {DAY_SHORT.map((d, i) => {
            const on = draft.cookDays.includes(i)
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => update({ cookDays: toggle(draft.cookDays, i).sort((a, b) => a - b) })}
                className={cn(
                  'aspect-square rounded-full text-[13px] font-semibold transition-all',
                  on ? 'bg-terra text-white shadow-[0_6px_14px_-6px_rgba(232,76,43,0.6)]' : 'bg-white text-ink shadow-card',
                )}
              >
                {trDayShort(i, lang)}
              </button>
            )
          })}
        </div>
      </div>

      {meals === 0 ? (
        <SoftWarning>{t('Chọn ít nhất 1 bữa và 1 ngày để Savory lên thực đơn.', 'Select at least 1 meal and 1 day for Savory to plan.')}</SoftWarning>
      ) : (
        <div className="flex items-center justify-between rounded-[22px] bg-ink p-4 text-white">
          <div>
            <p className="text-[12px] text-white/60">{t('Mỗi tuần', 'Every week')}</p>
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
