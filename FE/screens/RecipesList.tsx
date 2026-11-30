'use client'

import { Bookmark, Clock, Flame, Globe, Search, SearchX, Star, X } from 'lucide-react'
import type { Recipe } from '@/lib/types'
import { Empty } from '@/components/ui'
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

interface Props {
  recipes: Recipe[]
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

export function RecipeCard({ recipe, saved, onClick }: { recipe: Recipe; saved?: boolean; onClick: () => void }) {
  const { lang, t } = useLang()
  const title = lang === 'en' ? recipe.titleEn || trRecipeTitle(recipe.id, recipe.title, lang) : recipe.title
  return (
    <button type="button" onClick={onClick} className="group relative block aspect-[16/9.5] w-full overflow-hidden rounded-[24px] text-left shadow-card">
      <img src={recipe.image} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        {recipe.source === 'web' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-info px-2.5 py-1 text-[11px] font-medium text-white shadow-[0_2px_8px_rgba(29,78,216,0.35)]">
            <Globe size={12} strokeWidth={2} /> {t('AI tìm trên web', 'AI web recipe')}
          </span>
        ) : (
          <span />
        )}
        {saved && (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-terra shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
            <Bookmark size={15} strokeWidth={2} className="fill-terra" />
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="text-[19px] leading-[1.18] font-semibold tracking-[-0.02em]">{title}</p>
        <div className="mt-1.5 flex items-center gap-3 text-[13px] text-white/85">
          <span className="inline-flex items-center gap-1">
            <Clock size={13} strokeWidth={1.8} /> {recipe.cookMinutes} {t('phút', 'min')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame size={13} strokeWidth={1.8} /> {recipe.kcalPerServing} kcal
          </span>
          {recipe.ratingCount > 0 && (
            <span className="tabular inline-flex items-center gap-1">
              <Star size={13} strokeWidth={1.8} className="fill-gold text-gold" /> {lang === 'en' ? recipe.avgRating.toString() : recipe.avgRating.toString().replace('.', ',')}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

export function RecipesListScreen({ recipes, query, onQuery, filter, onFilter, saved, planIds, onOpenRecipe }: Props) {
  const { lang, t } = useLang()
  const list = recipes.filter((r) => matchesQuery(r, query) && (filter === 'all' || (filter === 'plan' ? planIds.includes(r.id) : saved.includes(r.id))))
  return (
    <div className="pb-6">
      <AppHeader
        eyebrow={`${recipes.length} ${t('món phù hợp với nhà bạn', 'recipes matched for your family')}`}
        title={t('Công thức', 'Recipes')}
      />
      <div className="space-y-4 px-5">
        <label className="flex h-12 items-center gap-2.5 rounded-full border border-ink/[0.06] bg-white px-4 shadow-card transition-all focus-within:border-terra focus-within:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]">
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
              className={cn('h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors', filter === f.id ? 'bg-ink text-white' : 'bg-white text-muted shadow-card')}
            >
              {lang === 'en' ? f.labelEn : f.label}
              {f.id === 'saved' && saved.length > 0 && <span className="tabular ml-1 opacity-70">{saved.length}</span>}
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <Empty
            icon={SearchX}
            title={filter === 'saved' && !query ? t('Chưa lưu món nào', 'No saved recipes yet') : t('Không tìm thấy món phù hợp', 'No matching recipes')}
            description={
              filter === 'saved' && !query
                ? t('Bấm “Lưu món” trong trang công thức để xem lại tại đây.', 'Tap “Save” on any recipe to bookmark it here.')
                : t('Thử từ khoá khác, ví dụ “gà”, “cà chua” hoặc “20 phút”.', 'Try another keyword like “chicken”, “tomato”, or “20 min”.')
            }
          />
        ) : (
          <div className="space-y-4">
            {list.map((r) => (
              <RecipeCard key={r.id} recipe={r} saved={saved.includes(r.id)} onClick={() => onOpenRecipe(r.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
