import { AirVent, AlertCircle, Blend, Check, CookingPot, EggFried, Flame, Gauge, Heater, Microwave, Minus, Plus, Soup, Timer, Waves, type LucideIcon } from 'lucide-react'
import type { CookTime } from '@/lib/types'
import { EQUIPMENT_OPTIONS } from '@/data/mock'
import { budgetError, draftCounts } from '@/lib/draft'
import { Card, MoneyText, NumberInput, type Tone } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'
import { focusCls } from '../parts'
import { SectionLabel } from './Shell'
import { toggle, type StepProps } from './types'

const EQUIP: Record<string, [LucideIcon, Tone]> = {
  bep: [Flame, 'terra'],
  noi_com: [CookingPot, 'amber'],
  noi_chien: [AirVent, 'info'],
  chao: [EggFried, 'amber'],
  vi_song: [Microwave, 'info'],
  lo_nuong: [Heater, 'terra'],
  may_xay: [Blend, 'herb'],
  ap_suat: [Gauge, 'alert'],
  lau: [Soup, 'terra'],
  xung_hap: [Waves, 'herb'],
}
const toneCls: Record<string, string> = {
  terra: 'bg-sand text-ink',
  amber: 'bg-sand text-ink',
  info: 'bg-mint text-ink',
  herb: 'bg-lime text-ink',
  alert: 'bg-alert-wash text-alert',
}
const TIMES: CookTime[] = [15, 30, 60]
const PRESETS = [400000, 600000, 900000]
const STEP = 50000

const EQUIP_EN: Record<string, string> = {
  bep: 'Gas / Induction Stove',
  noi_com: 'Rice Cooker',
  noi_chien: 'Air Fryer',
  chao: 'Nonstick Pan',
  vi_song: 'Microwave',
  lo_nuong: 'Oven',
  may_xay: 'Blender',
  ap_suat: 'Pressure Cooker',
  lau: 'Electric Pot',
  xung_hap: 'Steamer',
}

export function KitchenBudgetStep({ draft, update, focus }: StepProps) {
  const { lang, t } = useLang()
  const { meals, portions } = draftCounts(draft)
  const budget = draft.budget === '' ? 0 : Number(draft.budget)
  const error = budgetError(draft.budget)
  const perMeal = meals > 0 ? budget / meals : 0
  const perPortion = portions > 0 ? perMeal / portions : 0

  return (
    <div className="space-y-7">
      <div>
        <SectionLabel aside={<span className="tabular text-[12px] text-muted">{t(`Đã chọn ${draft.equipment.length}`, `${draft.equipment.length} selected`)}</span>}>
          {t('Thiết bị bếp', 'Kitchen Appliances')}
        </SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {EQUIPMENT_OPTIONS.map((e) => {
            const on = draft.equipment.includes(e.id)
            const [Icon, tone] = EQUIP[e.id]
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={on}
                onClick={() => update({ equipment: toggle(draft.equipment, e.id) })}
                className={cn('relative flex items-center gap-2.5 rounded-[18px] bg-white p-2.5 pr-3 text-left shadow-card transition-all', on && 'ring-2 ring-ink', focusCls(focus, `e-${e.id}`))}
              >
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', toneCls[tone])}>
                  <Icon size={17} strokeWidth={1.6} />
                </span>
                <span className="min-w-0 flex-1 text-[13px] leading-snug font-medium">{lang === 'en' ? (EQUIP_EN[e.id] ?? e.label) : e.label}</span>
                {on && (
                  <span className="animate-pop flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                    <Check size={11} strokeWidth={2.8} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <SectionLabel>{t('Thời gian nấu tối đa', 'Max Cook Time')}</SectionLabel>
        <div className="flex rounded-full bg-white p-1 shadow-card" role="radiogroup" aria-label={t('Thời gian nấu tối đa', 'Max cook time')}>
          {TIMES.map((mins) => {
            const on = draft.maxCookMinutes === mins
            return (
              <button
                key={mins}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => update({ maxCookMinutes: mins })}
                className={cn('inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-medium transition-all', on ? 'bg-ink text-white' : 'text-muted')}
              >
                <Timer size={14} strokeWidth={1.8} /> {mins} {t('phút', 'min')}
              </button>
            )
          })}
        </div>
      </div>

      <Card className={focusCls(focus, 'budget')}>
        <p className="text-[15px] font-medium">{t('Ngân sách đi chợ / tuần', 'Weekly Grocery Budget')}</p>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            aria-label="Giảm 50.000đ"
            onClick={() => update({ budget: String(Math.max(0, budget - STEP)) })}
            className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full bg-cream"
          >
            <Minus size={16} strokeWidth={1.8} />
            <span className="text-[9px] leading-none text-muted">50k</span>
          </button>
          <label
            className={cn(
              'flex h-14 min-w-0 flex-1 items-baseline justify-center gap-0.5 rounded-[18px] border px-3 pt-3 transition-all focus-within:bg-white',
              error ? 'border-alert/60 bg-alert-wash/40 focus-within:shadow-[0_0_0_4px_rgba(220,38,38,0.12)]' : 'border-ink/10 bg-cream/60 focus-within:border-ink/30 focus-within:shadow-[0_0_0_4px_rgba(23,32,26,0.06)]',
            )}
          >
            <NumberInput
              group
              value={draft.budget}
              onChange={(v) => update({ budget: v })}
              placeholder="Nhập số tiền"
              aria-label="Ngân sách tuần"
              aria-invalid={!!error}
              className="w-full min-w-0 text-center text-[26px] leading-none font-semibold tracking-[-0.02em] text-ink placeholder:text-[16px] placeholder:font-normal"
            />
            <span className="text-[18px] font-semibold text-ink">đ</span>
          </label>
          <button
            type="button"
            aria-label="Tăng 50.000đ"
            onClick={() => update({ budget: String(budget + STEP) })}
            className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full bg-ink text-white"
          >
            <Plus size={16} strokeWidth={1.8} />
            <span className="text-[9px] leading-none text-white/60">50k</span>
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          {PRESETS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => update({ budget: String(b) })}
              className={cn('flex-1 rounded-full py-2 text-[13px] font-medium transition-colors', budget === b ? 'bg-ink text-white' : 'bg-cream text-ink hover:bg-cream-deep')}
            >
              <MoneyText value={b} />
            </button>
          ))}
        </div>
        {error ? (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-alert">
            <AlertCircle size={15} strokeWidth={1.8} /> {error}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-[16px] bg-cream p-3">
            <div>
              <p className="text-[11px] text-muted">{t(`Mỗi bữa (${meals} bữa)`, `Per meal (${meals} meals)`)}</p>
              <MoneyText value={Math.round(perMeal / 100) * 100} className="text-[16px] font-semibold" />
            </div>
            <div>
              <p className="text-[11px] text-muted">{t('Mỗi suất', 'Per serving')}</p>
              <MoneyText value={Math.round(perPortion / 100) * 100} className="text-[16px] font-semibold" />
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
