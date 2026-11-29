import { useState } from 'react'
import { Check, ChevronDown, Pizza, ShieldAlert, Soup, type LucideIcon } from 'lucide-react'
import type { CuisineId } from '@/lib/types'
import { ALLERGY_OPTIONS, CUISINES, DIETS, DISLIKE_OPTIONS } from '@/data/mock'
import { Card } from '@/components/ui'
import { cn } from '@/lib/format'
import { trAllergen } from '@/lib/i18n/en'
import { useLang } from '@/state/LanguageContext'
import { focusCls } from '../parts'
import { SectionLabel } from './Shell'
import { AddCustom, IconChip } from './chips'
import { toggle, type StepProps } from './types'

const CUISINE_ICON: Record<CuisineId, LucideIcon> = { viet: Soup, a_dong: Soup, au_my: Pizza }
const CUISINE_TINT: Record<CuisineId, string> = { viet: 'bg-terra-wash text-terra', a_dong: 'bg-alert-wash text-alert', au_my: 'bg-amber-wash text-amber' }

const DIET_EN: Record<string, string> = {
  binh_thuong: 'Regular',
  eat_clean: 'Eat Clean',
  giau_dam: 'High Protein',
  an_chay: 'Vegetarian',
  thuan_chay: 'Vegan',
  keto: 'Keto',
  low_carb: 'Low-Carb',
  dia_trung_hai: 'Mediterranean',
  it_duong: 'Low Sugar',
}
const CUISINE_EN: Record<CuisineId, string> = {
  viet: 'Vietnamese',
  a_dong: 'East Asian',
  au_my: 'Western',
}
const SUBREGION_EN: Record<string, string> = {
  'Miền Bắc': 'Northern VN',
  'Miền Trung': 'Central VN',
  'Miền Nam': 'Southern VN',
  'Hàn Quốc': 'Korean',
  'Nhật Bản': 'Japanese',
  'Thái Lan': 'Thai',
  'Trung Hoa': 'Chinese',
  'Mì Ý': 'Pasta',
  'Áp chảo': 'Pan-seared',
  Salad: 'Salad',
  Sandwich: 'Sandwich',
}
const DISLIKE_EN: Record<string, string> = {
  'Hành tây': 'Onion',
  'Mướp đắng': 'Bitter melon',
  'Khổ qua': 'Bitter melon',
  'Nội tạng': 'Offal',
  'Ớt cay': 'Spicy chili',
  'Đồ cay': 'Spicy food',
  'Nấm': 'Mushrooms',
  'Rau mùi': 'Cilantro',
  'Mắm tôm': 'Shrimp paste',
  'Cần tây': 'Celery',
  'Gừng': 'Ginger',
}

export function TasteStep({ draft, update, focus }: StepProps) {
  const { lang, t } = useLang()
  const [open, setOpen] = useState<CuisineId | null>(null)
  const allergyList = [...ALLERGY_OPTIONS, ...draft.allergies.filter((a) => !ALLERGY_OPTIONS.includes(a))]
  const dislikeList = [...DISLIKE_OPTIONS, ...draft.dislikes.filter((d) => !DISLIKE_OPTIONS.includes(d))]

  const toggleCuisine = (id: CuisineId) => {
    const next = { ...draft.cuisines }
    if (next[id]) delete next[id]
    else next[id] = []
    update({ cuisines: next })
  }
  const toggleSub = (id: CuisineId, sub: string) => update({ cuisines: { ...draft.cuisines, [id]: toggle(draft.cuisines[id] ?? [], sub) } })

  return (
    <div className="space-y-7">
      <div>
        <SectionLabel>{t('Chế độ ăn', 'Diet')}</SectionLabel>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Chế độ ăn', 'Diet')}>
          {DIETS.map((d) => {
            const on = draft.diet === d.id
            return (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => update({ diet: d.id })}
                className={cn('h-9 rounded-full px-4 text-[14px] font-medium transition-all', on ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-ink/10')}
              >
                {lang === 'en' ? (DIET_EN[d.id] ?? d.label) : d.label}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <SectionLabel aside={<span className="text-[12px] text-muted">{t('Chọn nhiều', 'Multi-select')}</span>}>{t('Phong cách ẩm thực', 'Cuisines')}</SectionLabel>
        <Card padding="none" className="divide-y divide-ink/[0.06]">
          {CUISINES.map((c) => {
            const subs = draft.cuisines[c.id]
            const on = !!subs
            const expanded = open === c.id
            const Icon = CUISINE_ICON[c.id]
            return (
              <div key={c.id}>
                <div className="flex items-center gap-2 p-2 pl-3">
                  <button type="button" aria-pressed={on} onClick={() => toggleCuisine(c.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-[16px] py-1.5 text-left">
                    <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 transition-all', on ? 'border-terra bg-terra text-white' : 'border-ink/20')}>
                      {on && <Check size={14} strokeWidth={2.6} className="animate-pop" />}
                    </span>
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', CUISINE_TINT[c.id])}>
                      <Icon size={17} strokeWidth={1.7} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium">{lang === 'en' ? (CUISINE_EN[c.id] ?? c.label) : c.label}</span>
                      <span className="block truncate text-[12px] text-muted">{on && subs.length ? subs.map((s) => (lang === 'en' ? (SUBREGION_EN[s] ?? s) : s)).join(', ') : on ? t('Mọi vùng miền / phong cách', 'All regions & styles') : c.subs.map((s) => (lang === 'en' ? (SUBREGION_EN[s] ?? s) : s)).join(' · ')}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-label={`${expanded ? t('Thu gọn', 'Collapse') : t('Mở', 'Expand')} ${c.label}`}
                    onClick={() => setOpen(expanded ? null : c.id)}
                    className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors', expanded ? 'bg-ink text-white' : 'bg-cream text-ink')}
                  >
                    <ChevronDown size={17} strokeWidth={1.8} className={cn('transition-transform duration-300', expanded && 'rotate-180')} />
                  </button>
                </div>
                {expanded && (
                  <div className="animate-fade-in flex flex-wrap gap-2 px-4 pt-1 pb-4 pl-[60px]">
                    {c.subs.map((s) => {
                      const subOn = !!subs?.includes(s)
                      return (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={subOn}
                          onClick={() => toggleSub(c.id, s)}
                          className={cn(
                            'inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-medium transition-all',
                            subOn ? 'bg-terra text-white' : 'bg-cream text-ink hover:bg-cream-deep',
                          )}
                        >
                          {subOn && <Check size={12} strokeWidth={2.6} />}
                          {lang === 'en' ? (SUBREGION_EN[s] ?? s) : s}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </Card>
      </div>

      <div>
        <SectionLabel tone="alert">{t('Dị ứng · chặn tuyệt đối', 'Allergies · hard block')}</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {allergyList.map((a) => (
            <IconChip
              key={a}
              label={trAllergen(a, lang)}
              tone="alert"
              active={draft.allergies.includes(a)}
              onClick={() => update({ allergies: toggle(draft.allergies, a) })}
              className={focusCls(focus, `a-${a}`)}
            />
          ))}
        </div>
        <AddCustom placeholder={t('Dị ứng khác, ví dụ: Mè', 'Other allergy, e.g. Sesame')} existing={allergyList} onAdd={(v) => update({ allergies: [...draft.allergies, v] })} />
        <div className="mt-3 flex gap-2.5 rounded-[18px] bg-alert-wash p-3.5">
          <ShieldAlert size={18} strokeWidth={1.6} className="mt-0.5 shrink-0 text-alert" />
          <p className="text-[12px] leading-relaxed text-ink/75">
            {t(
              'Savory chặn cứng mọi món chứa thành phần dị ứng — kể cả trong nước dùng, nước chấm và gia vị.',
              'Savory strictly blocks all dishes containing allergens — including broths, dipping sauces, and seasonings.',
            )}
          </p>
        </div>
      </div>

      <div>
        <SectionLabel tone="amber">{t('Không thích · hạn chế', 'Dislikes · avoid')}</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {dislikeList.map((d) => (
            <IconChip
              key={d}
              label={lang === 'en' ? (DISLIKE_EN[d] ?? d) : d}
              tone="amber"
              active={draft.dislikes.includes(d)}
              onClick={() => update({ dislikes: toggle(draft.dislikes, d) })}
              className={focusCls(focus, `d-${d}`)}
            />
          ))}
        </div>
        <AddCustom placeholder={t('Món không thích khác', 'Other disliked ingredient')} existing={dislikeList} onAdd={(v) => update({ dislikes: [...draft.dislikes, v] })} />
      </div>
    </div>
  )
}
