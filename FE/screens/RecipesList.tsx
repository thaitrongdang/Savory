'use client'

import { Bookmark, Clock, Flame, Globe, Leaf, Refrigerator, Search, SearchX, Star, Timer, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Recipe } from '@/lib/types'
import { Empty } from '@/components/ui'
import { SPICES } from '@/data/mock'
import { useLang } from '@/state/LanguageContext'
import { trRecipeTitle } from '@/lib/i18n/en'
import { cn } from '@/lib/format'
import { AppHeader } from './parts'

export type RecipeFilter = 'all' | 'plan' | 'saved'

/** Lower-case and strip Vietnamese diacritics so "ga chien" matches "Gà chiên". */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')

export function matchesQuery(r: Recipe, q: string) {
  const needle = fold(q.trim())
  if (!needle) return true
  return [
    r.title,
    r.titleEn ?? '',
    ...r.tags,
    ...r.ingredients.flatMap((i) => [i.name, i.nameEn ?? '']),
  ].some((x) => fold(x).includes(needle))
}

/** Đồ trong tủ nhà bạn mà món này dùng tới (theo khai báo "Đồ đang có sẵn"). */
export function pantryHits(r: Recipe, pantry: string[]) {
  // Gia vị nhà nào cũng có (muối, nước mắm...) không tính, kẻo món nào cũng "có sẵn".
  pantry = pantry.filter((p) => !SPICES.includes(p))
  if (!pantry.length) return []
  const names = [...r.pantryUses, ...r.ingredients.map((i) => i.name)].map(fold)
  return pantry.filter((item) => {
    const f = fold(item)
    return names.some((n) => n.includes(f))
  })
}

type Preset = 'quick' | 'light' | 'pantry'
const PRESETS: Array<{ id: Preset; label: string; labelEn: string; icon: typeof Timer; test: (r: Recipe, pantry: string[]) => boolean }> = [
  { id: 'pantry', label: 'Nấu ngay với đồ có sẵn', labelEn: 'Cook with what you have', icon: Refrigerator, test: (r, p) => pantryHits(r, p).length >= 1 },
  { id: 'quick', label: 'Dưới 20 phút', labelEn: 'Under 20 min', icon: Timer, test: (r) => r.cookMinutes <= 20 },
  { id: 'light', label: 'Nhẹ bụng < 450 kcal', labelEn: 'Light < 450 kcal', icon: Leaf, test: (r) => r.kcalPerServing < 450 },
]

interface Props {
  recipes: Recipe[]
  /** Đồ đang có sẵn ở nhà (hồ sơ gia đình). */
  pantry?: string[]
  query: string
  onQuery: (q: string) => void
  filter: RecipeFilter
  onFilter: (f: RecipeFilter) => void
  saved: string[]
  planIds: string[]
  onOpenRecipe: (id: string) => void
}

const FILTERS: Array<{ id: RecipeFilter; label: string; labelEn: string }> = [
  { id: 'all', label: 'Tất cả', labelEn: 'All' },
  { id: 'plan', label: 'Trong thực đơn', labelEn: 'In plan' },
  { id: 'saved', label: 'Đã lưu', labelEn: 'Saved' },
]

export function RecipeCard({ recipe, saved, pantry = [], onClick }: { recipe: Recipe; saved?: boolean; pantry?: string[]; onClick: () => void }) {
  const { lang, t } = useLang()
  const have = pantryHits(recipe, pantry).length
  const title = lang === 'en' ? recipe.titleEn || trRecipeTitle(recipe.id, recipe.title, lang) : recipe.title
  return (
    <button type="button" onClick={onClick} className="group block w-full rounded-[30px] bg-white p-2 text-left shadow-card">
      <div className="relative aspect-[16/10.5] overflow-hidden rounded-[24px]">
        <img src={recipe.image} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/0 to-black/0" />
        <div className="absolute inset-x-3 top-3 flex flex-wrap gap-1.5">
          {recipe.source === 'web' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-info">
              <Globe size={12} strokeWidth={2} /> {t('AI tìm trên web', 'AI web recipe')}
            </span>
          )}
          {have > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-[11px] font-semibold text-ink">
              <Refrigerator size={12} strokeWidth={2} /> {t(`Có sẵn ${have} nguyên liệu`, `${have} in your pantry`)}
            </span>
          )}
        </div>
        <p className="absolute inset-x-0 bottom-0 py-4 pr-16 pl-4 text-[20px] leading-[1.15] font-medium tracking-[-0.02em] text-white">{title}</p>
        {saved && (
          <span className="absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink">
            <Bookmark size={17} strokeWidth={2} className="fill-ink" />
          </span>
        )}
      </div>
      <div className="flex items-end gap-5 px-3 pt-3.5 pb-2">
        <Metric value={recipe.cookMinutes} unit={t('phút', 'min')} bar="bg-mint-deep" icon={<Clock size={12} strokeWidth={2} />} />
        <Metric value={recipe.kcalPerServing} unit="kcal" bar="bg-lime-deep" icon={<Flame size={12} strokeWidth={2} />} />
        {recipe.ratingCount > 0 && (
          <Metric
            value={lang === 'en' ? recipe.avgRating.toString() : recipe.avgRating.toString().replace('.', ',')}
            unit="★"
            bar="bg-sand-deep"
            icon={<Star size={12} strokeWidth={2} />}
          />
        )}
      </div>
    </button>
  )
}

function Metric({ value, unit, bar, icon }: { value: string | number; unit: string; bar: string; icon: ReactNode }) {
  return (
    <span className="block">
      <span className="tabular flex items-baseline gap-0.5 text-[18px] leading-none font-medium tracking-[-0.02em]">
        {value}
        <span className="text-[12px] font-normal text-muted">{unit}</span>
        <span className="sr-only">{icon}</span>
      </span>
      <span className={cn('mt-2 block h-1.5 w-14 rounded-full', bar)} />
    </span>
  )
}

export function RecipesListScreen({ recipes, pantry = [], query, onQuery, filter, onFilter, saved, planIds, onOpenRecipe }: Props) {
  const { lang, t } = useLang()
  const [preset, setPreset] = useState<Preset | null>(null)
  const presetTest = PRESETS.find((p) => p.id === preset)?.test
  const list = recipes.filter(
    (r) =>
      matchesQuery(r, query) &&
      (filter === 'all' || (filter === 'plan' ? planIds.includes(r.id) : saved.includes(r.id))) &&
      (!presetTest || presetTest(r, pantry)),
  )
  return (
    <div className="pb-6">
      <AppHeader
        eyebrow={`${recipes.length} ${t('món phù hợp với nhà bạn', 'recipes matched for your family')}`}
        title={t('Công thức', 'Recipes')}
      />
      <div className="space-y-4 px-5">
        <label className="flex h-13 items-center gap-2.5 rounded-full border border-transparent bg-white px-5 transition-all focus-within:border-ink/20">
          <Search size={18} strokeWidth={1.7} className="text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t('Tìm món ăn, nguyên liệu...', 'Search dishes, ingredients...')}
            aria-label={t('Tìm món ăn, nguyên liệu', 'Search dishes or ingredients')}
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/70 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => onQuery('')} aria-label={t('Xoá tìm kiếm', 'Clear search')} className="flex h-6 w-6 items-center justify-center rounded-full bg-ink/[0.08] text-muted">
              <X size={13} strokeWidth={2} />
            </button>
          )}
        </label>
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilter(f.id)}
              className={cn('h-10 flex-1 rounded-full px-2 text-[13.5px] font-medium whitespace-nowrap transition-colors', filter === f.id ? 'bg-[#141414] text-white' : 'bg-transparent text-ink ring-1 ring-ink/[0.1]')}
            >
              {lang === 'en' ? f.labelEn : f.label}
              {f.id === 'saved' && saved.length > 0 && <span className="tabular ml-1 opacity-70">{saved.length}</span>}
            </button>
          ))}
        </div>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {PRESETS.filter((p) => p.id !== 'pantry' || pantry.some((x) => !SPICES.includes(x))).map((p) => {
            const on = preset === p.id
            const Icon = p.icon
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPreset(on ? null : p.id)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 text-[13px] font-medium transition-all',
                  on ? 'border-lime-deep bg-lime text-ink' : 'border-transparent bg-white text-ink/80',
                )}
              >
                <Icon size={15} strokeWidth={1.9} /> {lang === 'en' ? p.labelEn : p.label}
              </button>
            )
          })}
        </div>
        {list.length === 0 ? (
          <Empty
            icon={SearchX}
            title={filter === 'saved' && !query && !preset ? t('Chưa lưu món nào', 'No saved recipes yet') : t('Không tìm thấy món phù hợp', 'No matching recipes')}
            description={
              filter === 'saved' && !query && !preset
                ? t('Bấm “Lưu món” trong trang công thức để xem lại tại đây.', 'Tap “Save” on any recipe to bookmark it here.')
                : t('Thử từ khoá khác, ví dụ “gà”, “cà chua” hoặc “20 phút”.', 'Try another keyword like “chicken”, “tomato”, or “20 min”.')
            }
          />
        ) : (
          <div className="space-y-4">
            {list.map((r) => (
              <RecipeCard key={r.id} recipe={r} pantry={pantry} saved={saved.includes(r.id)} onClick={() => onOpenRecipe(r.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
