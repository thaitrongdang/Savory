import { Check } from 'lucide-react'
import { PANTRY_ITEMS, SPICES } from '@/data/mock'
import { Card } from '@/components/ui'
import { cn } from '@/lib/format'
import { useLang } from '@/state/LanguageContext'
import { focusCls } from '../parts'
import { SectionLabel } from './Shell'
import { AddCustom, IngredientIcon } from './chips'
import { toggle, type StepProps } from './types'

const PANTRY_EN: Record<string, string> = {
  Muối: 'Salt',
  Đường: 'Sugar',
  'Nước mắm': 'Fish sauce',
  'Dầu ăn': 'Cooking oil',
  Tiêu: 'Black pepper',
  Tỏi: 'Garlic',
  Gạo: 'Rice',
  'Trứng gà': 'Eggs',
  'Hành tím': 'Shallots',
  'Cà chua': 'Tomatoes',
  'Hành lá': 'Scallions',
  'Bún khô': 'Dry noodles',
  'Đậu phụ': 'Tofu',
  'Cà rốt': 'Carrots',
  'Hạt nêm': 'Seasoning powder',
  'Thịt heo': 'Pork',
  'Ức gà': 'Chicken breast',
  'Hành tỏi': 'Shallots & garlic',
  'Cải xanh': 'Mustard greens',
  'Mì Ý': 'Pasta',
  'Đậu hũ': 'Tofu',
  'Sữa tươi': 'Fresh milk',
}

export function PantryStep({ draft, update, focus }: StepProps) {
  const { lang, t } = useLang()
  const customs = draft.pantry.filter((p) => !SPICES.includes(p) && !PANTRY_ITEMS.includes(p))
  const items = [...PANTRY_ITEMS, ...customs]
  const spiceCount = SPICES.filter((s) => draft.pantry.includes(s)).length
  const itemCount = items.filter((s) => draft.pantry.includes(s)).length
  const tr = (name: string) => (lang === 'en' ? (PANTRY_EN[name] ?? name) : name)
  return (
    <div className="space-y-7">
      <div>
        <SectionLabel aside={<span className="tabular text-[12px] text-muted">{spiceCount}/6 {t('có sẵn', 'on hand')}</span>}>{t('Gia vị cơ bản', 'Basic Seasonings')}</SectionLabel>
        <p className="-mt-1.5 mb-3 text-[13px] text-muted">{t('Đã chọn sẵn — chạm để bỏ nếu nhà đang hết.', 'Pre-selected — tap to uncheck if out of stock.')}</p>
        <div className="grid grid-cols-3 gap-2">
          {SPICES.map((s) => {
            const on = draft.pantry.includes(s)
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => update({ pantry: toggle(draft.pantry, s) })}
                className={cn(
                  'relative flex flex-col items-center gap-2 rounded-[20px] bg-white px-2 py-3.5 shadow-card transition-all',
                  on ? 'ring-2 ring-herb' : 'opacity-55',
                )}
              >
                <IngredientIcon name={s} size={36} />
                <span className={cn('text-[13px] font-medium', !on && 'line-through decoration-ink/30')}>{tr(s)}</span>
                {on && (
                  <span className="absolute top-2 right-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-herb text-white">
                    <Check size={11} strokeWidth={2.8} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <SectionLabel aside={<span className="tabular text-[12px] text-muted">{t(`Đã chọn ${itemCount}`, `${itemCount} selected`)}</span>}>{t('Thực phẩm trong bếp', 'Pantry & Fridge Items')}</SectionLabel>
        <Card padding="none" className="grid grid-cols-2 gap-px overflow-hidden bg-ink/[0.06]">
          {items.map((it) => {
            const on = draft.pantry.includes(it)
            return (
              <button
                key={it}
                type="button"
                aria-pressed={on}
                onClick={() => update({ pantry: toggle(draft.pantry, it) })}
                className={cn('flex items-center gap-2.5 bg-white px-3 py-3 text-left transition-colors', on && 'bg-lime', focusCls(focus, `p-${it}`))}
              >
                <IngredientIcon name={it} size={32} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{tr(it)}</span>
                <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all', on ? 'border-herb bg-herb text-white' : 'border-ink/15')}>
                  {on && <Check size={11} strokeWidth={2.8} className="animate-pop" />}
                </span>
              </button>
            )
          })}
        </Card>
        <AddCustom placeholder={t('Thêm đồ có sẵn, ví dụ: Khoai tây', 'Add item on hand, e.g. Potatoes')} existing={[...SPICES, ...items]} onAdd={(v) => update({ pantry: [...draft.pantry, v] })} />
      </div>
      <p className="text-center text-[12px] leading-relaxed text-muted">{t('Savory ưu tiên món dùng đồ có sẵn và không đưa chúng vào giỏ đi chợ.', 'Savory prioritizes ingredients you already have and excludes them from your shopping cart.')}</p>
    </div>
  )
}
