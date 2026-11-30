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

/** Thẻ dọc lớn trong băng trượt ngang: ảnh tràn, tên món chữ đậm ở chân thẻ. */
export function RecipeCard({ recipe, saved, pantry = [], onClick }: { recipe: Recipe; saved?: boolean; pantry?: string[]; onClick: () => void }) {
  const { lang, t } = useLang()
  const title = lang === 'en' ? recipe.titleEn || trRecipeTitle(recipe.id, recipe.title, lang) : recipe.title
  const have = pantryHits(recipe, pantry).length
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative block aspect-[3/4.15] w-[74%] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[26px] text-left shadow-[0_16px_32px_-18px_rgba(0,0,0,0.55)]"
    >
      <img src={recipe.image} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/0 to-black/75" />
      <div className="absolute inset-x-4 top-4 flex items-center justify-between text-[13px] font-semibold text-white">
        <span className="inline-flex items-center gap-1.5">
          {recipe.ratingCount > 0 ? (
            <>
              <Star size={16} strokeWidth={2} /> {lang === 'en' ? recipe.avgRating.toString() : recipe.avgRating.toString().replace('.', ',')}
            </>
          ) : saved ? (
            <Bookmark size={16} strokeWidth={2} className="fill-white" />
          ) : recipe.source === 'web' ? (
            <>
              <Globe size={15} strokeWidth={2} /> {t('Từ web', 'Web')}
            </>
          ) : (
            <>
              <Clock size={15} strokeWidth={2} /> {recipe.cookMinutes}′
            </>
          )}
        </span>
        {have > 0 && (
          <span className="inline-flex items-center gap-1" title={t('Nguyên liệu nhà đang có', 'Ingredients you have')}>
            <Refrigerator size={16} strokeWidth={2} /> {have}/{recipe.ingredients.length}
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="line-clamp-3 text-[24px] leading-[1.12] font-bold tracking-[-0.02em]">{title}</p>
        <p className="mt-2 flex items-center gap-3 text-[12.5px] text-white/80">
          <span className="inline-flex items-center gap-1">
            <Clock size={12} strokeWidth={2} /> {recipe.cookMinutes} {t('phút', 'min')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={12} strokeWidth={2} /> {recipe.kcalPerServing} kcal
          </span>
        </p>
      </div>
    </button>
  )
}

/** Dòng gọn: ảnh vuông nhỏ + tên + thời gian/kcal. */
function RecipeRow({ recipe, saved, pantry, onClick }: { recipe: Recipe; saved: boolean; pantry: string[]; onClick: () => void }) {
  const { lang, t } = useLang()
  const title = lang === 'en' ? recipe.titleEn || trRecipeTitle(recipe.id, recipe.title, lang) : recipe.title
  const have = pantryHits(recipe, pantry).length
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-[20px] bg-white p-2.5 pr-4 text-left shadow-card">
      <img src={recipe.image} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-[14px] object-cover" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-[15px] font-semibold">{title}</span>
        <span className="mt-1 flex items-center gap-3 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={12} strokeWidth={2} /> {recipe.cookMinutes} {t('phút', 'min')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={12} strokeWidth={2} /> {recipe.kcalPerServing} kcal
          </span>
          {have > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-brand-dark">
              <Refrigerator size={12} strokeWidth={2} /> {have}
            </span>
          )}
        </span>
      </span>
      {saved && <Bookmark size={16} strokeWidth={2} className="shrink-0 fill-brand text-brand" />}
    </button>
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
        <label data-guide="recipes-search" className="flex h-12 items-center gap-2.5 rounded-full border border-transparent bg-white px-5 shadow-card transition-all focus-within:border-brand/40">
          <Search size={18} strokeWidth={2} className="text-brand" />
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
        <div data-guide="recipes-filters" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilter(f.id)}
              className={cn('h-9 shrink-0 rounded-full px-4 text-[13.5px] font-semibold whitespace-nowrap transition-colors', filter === f.id ? 'bg-brand text-white' : 'bg-white text-ink shadow-card')}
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
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-all',
                  on ? 'border-brand bg-brand text-white' : 'border-brand/30 bg-white text-brand-dark',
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
          <>
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-px-5 px-5 pb-2">
              {list.slice(0, 8).map((r) => (
                <RecipeCard key={r.id} recipe={r} pantry={pantry} saved={saved.includes(r.id)} onClick={() => onOpenRecipe(r.id)} />
              ))}
            </div>
            {list.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <h2 className="text-[18px] font-bold tracking-[-0.02em]">
                  {t('Tất cả món', 'All recipes')} <span className="text-[14px] font-medium text-muted">{list.length}</span>
                </h2>
                {list.map((r) => (
                  <RecipeRow key={r.id} recipe={r} pantry={pantry} saved={saved.includes(r.id)} onClick={() => onOpenRecipe(r.id)} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
