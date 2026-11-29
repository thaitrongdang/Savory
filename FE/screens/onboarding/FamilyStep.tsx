import { Baby, Check, ChevronDown, Dumbbell, Leaf, Minus, Plus, RotateCcw, Scale, Sparkles, TrendingDown, User, Users, type LucideIcon } from 'lucide-react'
import type { Goal } from '@/lib/types'
import { draftCounts, nutritionDefaults, type NutritionDraft } from '@/lib/draft'
import { Card, IconBadge, NumberInput } from '@/components/ui'
import { cn, formatAmount } from '@/lib/format'
import { useLang } from '@/state/LanguageContext'
import { focusCls } from '../parts'
import { SectionLabel, SoftWarning } from './Shell'
import type { StepProps } from './types'

function PersonRow({
  icon: Icon,
  label,
  hint,
  value,
  onChange,
  focus,
  focusKey,
}: {
  icon: LucideIcon
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
  focus?: string
  focusKey: string
}) {
  const n = value === '' ? 0 : Number(value)
  return (
    <div className="flex items-center gap-3 py-3.5">
      <IconBadge icon={Icon} tone="terra" size={40} />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{label}</p>
        <p className="text-[12px] text-muted">{hint}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Bớt ${label.toLowerCase()}`}
          disabled={n <= 0}
          onClick={() => onChange(String(Math.max(0, n - 1)))}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-cream transition-opacity disabled:opacity-35"
        >
          <Minus size={15} strokeWidth={1.8} />
        </button>
        <NumberInput
          value={value}
          onChange={onChange}
          aria-label={`Số ${label.toLowerCase()}`}
          placeholder="0"
          className="h-10 w-[52px] rounded-[14px] border border-ink/10 text-center text-[18px] font-semibold transition-all focus:border-terra focus:bg-white focus:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]"
        />
        <button
          type="button"
          aria-label={`Thêm ${label.toLowerCase()}`}
          onClick={() => onChange(String(n + 1))}
          className={cn('flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white', focusCls(focus, focusKey))}
        >
          <Plus size={15} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  )
}

const GOALS: Array<{ id: Goal; title: string; titleEn: string; desc: string; descEn: string; icon: LucideIcon }> = [
  { id: 'can_bang', title: 'Giữ cân & ăn cân bằng', titleEn: 'Maintain weight & eat balanced', desc: 'Đủ chất, đa dạng cho cả nhà', descEn: 'Nutritious & varied for everyone', icon: Scale },
  { id: 'giam_can', title: 'Giảm cân nhẹ nhàng', titleEn: 'Gentle weight loss', desc: 'Ít tinh bột, nhiều rau và đạm nạc', descEn: 'Lower carbs, more greens & lean protein', icon: TrendingDown },
  { id: 'tang_co', title: 'Tăng cơ / Tăng cân', titleEn: 'Build muscle / Gain weight', desc: 'Giàu đạm, năng lượng cao hơn', descEn: 'High protein & extra calories', icon: Dumbbell },
]

const NUTRI_FIELDS: Array<{ key: keyof NutritionDraft; label: string; labelEn: string; unit: string }> = [
  { key: 'kcal', label: 'Calo/ngày', labelEn: 'Calories/day', unit: 'kcal' },
  { key: 'protein', label: 'Đạm', labelEn: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Tinh bột', labelEn: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Chất béo', labelEn: 'Fat', unit: 'g' },
]

function NutritionPanel({ goal, value, onChange, onSkip }: { goal: Goal; value: NutritionDraft | null; onChange: (v: NutritionDraft | null) => void; onSkip: () => void }) {
  const { t } = useLang()
  const defaults = nutritionDefaults(goal)
  if (!value) {
    return (
      <div className="flex items-center gap-3 p-4">
        <Sparkles size={18} strokeWidth={1.6} className="shrink-0 text-info" />
        <p className="flex-1 text-[13px] leading-relaxed text-muted">{t('Savory AI sẽ tự tính thông số dinh dưỡng phù hợp.', 'Savory AI will automatically calculate suitable nutrition targets.')}</p>
        <button type="button" onClick={() => onChange(defaults)} className="shrink-0 rounded-full bg-cream px-3 py-1.5 text-[13px] font-medium">
          {t('Tự nhập', 'Custom')}
        </button>
      </div>
    )
  }
  const anyModified = NUTRI_FIELDS.some((f) => value[f.key] !== defaults[f.key])
  return (
    <div className="animate-fade-in p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[13px] text-muted">{t('Mỗi người lớn / ngày', 'Per adult / day')}</p>
        {anyModified && (
          <button type="button" onClick={() => onChange(defaults)} className="inline-flex items-center gap-1 text-[12px] font-medium text-muted hover:text-ink">
            <RotateCcw size={12} strokeWidth={1.8} /> {t('Khôi phục mặc định', 'Reset defaults')}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {NUTRI_FIELDS.map((f) => {
          const modified = value[f.key] !== defaults[f.key]
          return (
            <label
              key={f.key}
              className="block cursor-text rounded-[16px] border border-ink/10 bg-cream/60 px-3 py-2.5 transition-all focus-within:border-terra focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]"
            >
              <span className="flex items-center justify-between text-[12px] text-muted">
                {t(f.label, f.labelEn)}
                {modified && <span className="animate-fade-in text-[11px] font-medium text-terra">{t('Đã chỉnh', 'Edited')}</span>}
              </span>
              <span className="mt-0.5 flex items-baseline gap-1">
                <NumberInput
                  value={value[f.key]}
                  onChange={(v) => onChange({ ...value, [f.key]: v })}
                  placeholder={defaults[f.key]}
                  aria-label={t(f.label, f.labelEn)}
                  className="w-full min-w-0 text-[19px] font-semibold"
                />
                <span className="text-[12px] text-muted">{f.unit}</span>
              </span>
            </label>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          onChange(null)
          onSkip()
        }}
        className="mt-3 w-full rounded-full py-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-cream hover:text-ink"
      >
        {t('Bỏ qua thông số — để AI tự quyết định →', 'Skip macros — let AI decide →')}
      </button>
    </div>
  )
}

export function FamilyStep({ draft, update, focus, onSkip }: StepProps & { onSkip: () => void }) {
  const { t } = useLang()
  const { adults, children, portions, total } = draftCounts(draft)
  const warning =
    total === 0
      ? t('Cần ít nhất 1 người ăn để Savory tính khẩu phần.', 'At least 1 person is needed to calculate portions.')
      : adults === 0 && children > 0
        ? t('Chưa có người lớn nào. Savory vẫn lên thực đơn, nhưng hãy kiểm tra lại số người nhé.', 'No adults selected. Savory can still plan meals, but please double-check headcount.')
        : total > 15
          ? t(`Nhóm ${total} người khá đông — nhớ đặt ngân sách tương ứng ở bước 5.`, `Group of ${total} is quite large — remember to set a matching budget in step 5.`)
          : null

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <Card padding="none" className="divide-y divide-ink/[0.06] px-4">
          <PersonRow icon={User} label={t('Người lớn', 'Adults')} hint={t('Tính 1 suất / bữa', '1 serving / meal')} value={draft.adults} onChange={(v) => update({ adults: v })} focus={focus} focusKey="adults-plus" />
          <PersonRow icon={Baby} label={t('Trẻ em', 'Children')} hint={t('Tính 0,5 suất / bữa', '0.5 serving / meal')} value={draft.children} onChange={(v) => update({ children: v })} focus={focus} focusKey="children-plus" />
        </Card>
        <div className="flex items-center gap-3 rounded-[18px] bg-terra-wash px-4 py-3">
          <Users size={18} strokeWidth={1.6} className="text-terra" />
          <p className="flex-1 text-[14px]">{t('Mỗi bữa nấu', 'Cook per meal')}</p>
          <p key={portions} className="tabular animate-pop text-[18px] font-semibold text-terra">
            {formatAmount(portions)} {t('suất', 'servings')}
          </p>
        </div>
        {warning && <SoftWarning>{warning}</SoftWarning>}
      </div>

      <div>
        <SectionLabel>{t('Mục tiêu dinh dưỡng', 'Nutrition Goal')}</SectionLabel>
        <button
          type="button"
          onClick={() => {
            update({ goal: null, nutrition: null })
            onSkip()
          }}
          className="mb-3 flex w-full items-center gap-3 rounded-[20px] bg-herb-wash px-4 py-3.5 text-left text-herb transition-transform active:scale-[0.99]"
        >
          <Leaf size={19} strokeWidth={1.7} />
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">{t('Không, cứ giữ đơn giản', 'No, keep it simple')}</span>
            <span className="block text-[12px] text-herb/80">{t('Bỏ qua mục tiêu, sang bước tiếp theo', 'Skip goal and go to the next step')}</span>
          </span>
          <span aria-hidden className="text-[18px]">→</span>
        </button>
        <div className="space-y-2.5">
          {GOALS.map((g) => {
            const selected = draft.goal === g.id
            return (
              <div
                key={g.id}
                className={cn(
                  'overflow-hidden rounded-[22px] border-2 bg-white transition-all duration-300',
                  selected ? 'border-ink shadow-float' : 'border-transparent shadow-card',
                )}
              >
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-expanded={selected}
                  onClick={() => !selected && update({ goal: g.id, nutrition: nutritionDefaults(g.id) })}
                  className={cn('flex w-full items-center gap-3 p-3.5 text-left transition-colors duration-300', selected ? 'bg-ink text-white' : 'bg-white', focusCls(focus, `goal-${g.id}`))}
                >
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', selected ? 'bg-white/12 text-white' : 'bg-terra-wash text-terra')}>
                    <g.icon size={18} strokeWidth={1.6} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{t(g.title, g.titleEn)}</span>
                    <span className={cn('block text-[12px]', selected ? 'text-white/65' : 'text-muted')}>{t(g.desc, g.descEn)}</span>
                  </span>
                  {selected ? (
                    <span className="animate-pop inline-flex shrink-0 items-center gap-1 rounded-full bg-herb px-2.5 py-1 text-[12px] font-medium text-white">
                      <Check size={12} strokeWidth={2.6} /> {t('Đã chọn', 'Selected')}
                    </span>
                  ) : (
                    <ChevronDown size={18} strokeWidth={1.6} className="shrink-0 text-muted" />
                  )}
                </button>
                {selected && <NutritionPanel goal={g.id} value={draft.nutrition} onChange={(n) => update({ nutrition: n })} onSkip={onSkip} />}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
