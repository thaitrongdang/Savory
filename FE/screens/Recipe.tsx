'use client'

import { useEffect, useRef, useState } from 'react'
import { Bookmark, BookOpen, Check, ChevronLeft, Clock, ExternalLink, Flame, Globe, Minus, Plus, Send, Share2, Sparkles } from 'lucide-react'
import type { Recipe } from '@/lib/types'
import { FEEDBACK_REASONS } from '@/data/mock'
import { Badge, Button, Card, IconBadge, Stars } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trCategory, trRecipeTitle, trTag } from '@/lib/i18n/en'
import { cn, formatAmount } from '@/lib/format'
import { focusCls } from './parts'

type Tab = 'ingredients' | 'steps'

interface Props {
  recipe: Recipe
  servings: number
  onServings: (n: number) => void
  rating: number
  onRate: (n: number) => void
  saved: boolean
  onToggleSave: () => void
  /** Returns the learned taste traits so the screen can confirm what changed. */
  onSubmitFeedback: (reasonIds: string[], text: string) => string[]
  onBack?: () => void
  focus?: string
  focusStar?: number
}

const MACROS = [
  { key: 'proteinG', label: 'Đạm', labelEn: 'Protein', color: '#9FCBB9', kcalPerG: 4 },
  { key: 'carbsG', label: 'Tinh bột', labelEn: 'Carbs', color: '#C7DC86', kcalPerG: 4 },
  { key: 'fatG', label: 'Béo', labelEn: 'Fat', color: '#E9CF9C', kcalPerG: 9 },
] as const

function ShareButton({ recipeId, title, compact }: { recipeId: string; title: string; compact?: boolean }) {
  const { t: tr } = useLang()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const t = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  const share = async () => {
    const url = `${window.location.origin}/workspace/recipe/${recipeId}`
    // Native share sheet on touch devices; clipboard everywhere else (and as fallback).
    const touch = window.matchMedia('(pointer: coarse)').matches
    try {
      if (touch && navigator.share) await navigator.share({ title: `${title} — Savory`, url })
      else await navigator.clipboard.writeText(url)
      setState('copied')
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url)
        setState('copied')
      } catch {
        setState('failed')
      }
    }
    window.clearTimeout(t.current)
    t.current = window.setTimeout(() => setState('idle'), 2200)
  }
  if (compact) {
    return (
      <button
        type="button"
        onClick={share}
        aria-live="polite"
        aria-label={state === 'copied' ? tr('Đã chép liên kết!', 'Link copied!') : tr('Chia sẻ', 'Share')}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-black/25 backdrop-blur"
      >
        {state === 'copied' ? <Check size={18} strokeWidth={2.4} className="animate-pop" /> : <Share2 size={18} strokeWidth={2} />}
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={share}
      aria-live="polite"
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-medium transition-all active:scale-[0.97]',
        state === 'copied' ? 'bg-herb-wash text-herb' : state === 'failed' ? 'bg-alert-wash text-alert' : 'bg-white text-ink shadow-card',
      )}
    >
      {state === 'copied' ? <Check size={17} strokeWidth={2.2} className="animate-pop" /> : <Share2 size={17} strokeWidth={1.8} />}
      {state === 'copied' ? tr('Đã chép liên kết!', 'Link copied!') : state === 'failed' ? tr('Chưa chép được', 'Copy failed') : tr('Chia sẻ', 'Share')}
    </button>
  )
}

function FeedbackPanel({ stars, onSubmit }: { stars: number; onSubmit: (reasons: string[], text: string) => string[] }) {
  const { t } = useLang()
  const [reasons, setReasons] = useState<string[]>([])
  const [text, setText] = useState('')
  const [learned, setLearned] = useState<string[] | null>(null)

  const appendReason = (id: string, label: string) => {
    if (reasons.includes(id)) return
    setReasons([...reasons, id])
    setText((cur) => (cur.trim() ? `${cur.trim().replace(/[.,;]$/, '')}, ${label.toLowerCase()}` : label))
  }

  if (learned) {
    return (
      <div role="status" className="animate-fade-up mt-4 rounded-[18px] bg-herb-wash p-4 text-left">
        <p className="text-[14px] leading-relaxed font-semibold text-herb">
          {t('✓ AI đã ghi nhận góp ý của bạn để điều chỉnh thực đơn tuần sau', '✓ Savory AI saved your feedback for next week’s plan')}
        </p>
        {learned.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {learned.map((l) => (
              <Badge key={l} tone="amber">
                {t('Tránh:', 'Avoid:')} {l}
              </Badge>
            ))}
          </div>
        )}
        <p className="mt-2 text-[12px] leading-relaxed text-ink/70">
          {t('Xem chi tiết ở mục “AI hiểu bạn thế nào” trong Thực đơn.', 'See updates in “How Savory AI knows your taste” on the Plan tab.')}
        </p>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mt-4 rounded-[20px] border border-terra/20 bg-terra-wash/50 p-4 text-left">
      <p className="flex items-start gap-2 text-[14px] leading-snug font-semibold text-terra">
        <Sparkles size={15} strokeWidth={1.8} className="mt-0.5 shrink-0" />
        {t(`Góp ý để Savory AI học khẩu vị của bạn (${stars} sao)`, `Tell Savory AI what to improve (${stars}★)`)}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {FEEDBACK_REASONS.map((r) => {
          const on = reasons.includes(r.id)
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={on}
              onClick={() => appendReason(r.id, r.label)}
              className={cn('inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-medium transition-all', on ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-ink/10')}
            >
              {on ? <Check size={12} strokeWidth={2.6} /> : <span aria-hidden>+</span>}
              {r.label}
            </button>
          )
        })}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={300}
        aria-label={t('Góp ý cho Savory AI', 'Feedback for Savory AI')}
        placeholder={t('VD: Món hơi ngọt, lần sau ưu tiên món thanh đạm ít dầu hơn...', 'E.g. A bit too sweet, prefer lighter low-oil dishes next week...')}
        className="mt-3 w-full resize-none rounded-[16px] border border-ink/10 bg-white px-3.5 py-3 text-[14px] leading-relaxed outline-none transition-all placeholder:text-muted/70 focus:border-terra focus:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]"
      />
      <Button block variant="primary" className="mt-2" disabled={!reasons.length && !text.trim()} onClick={() => setLearned(onSubmit(reasons, text))} icon={<Send size={15} strokeWidth={1.9} />}>
        {t('Gửi phản hồi cho AI', 'Send feedback to AI')}
      </Button>
    </div>
  )
}

export function RecipeScreen({ recipe, servings, onServings, rating, onRate, saved, onToggleSave, onSubmitFeedback, onBack, focus, focusStar }: Props) {
  const { lang, t } = useLang()
  const [tab, setTab] = useState<Tab>('ingredients')
  const [checked, setChecked] = useState<string[]>([])
  const [ratingKey, setRatingKey] = useState(0)
  const factor = servings / recipe.baseServings
  const scaled = servings !== recipe.baseServings
  const groups = [...new Set(recipe.ingredients.map((i) => i.group))]
  const macroKcal = MACROS.map((m) => recipe[m.key] * m.kcalPerG)
  const macroSum = macroKcal.reduce((a, b) => a + b, 0) || 1
  const totalMinutes = recipe.steps.reduce((s, x) => s + x.minutes, 0)
  const displayTitle =
    lang === 'en' ? recipe.titleEn || trRecipeTitle(recipe.id, recipe.title, lang) : recipe.title

  return (
    <div className="space-y-5 px-5 pt-2 pb-8">
      <div className="relative -mx-5 -mt-2 aspect-[4/3.6] overflow-hidden rounded-b-[32px]">
        <img src={recipe.image} alt={displayTitle} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/0 to-black/75" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-white">
          <button type="button" onClick={onBack} aria-label={t('Quay lại', 'Back')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/25 backdrop-blur">
            <ChevronLeft size={22} strokeWidth={2} />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSave}
              aria-pressed={saved}
              aria-label={saved ? t('Bỏ lưu món', 'Unsave') : t('Lưu món', 'Save')}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/25 backdrop-blur"
            >
              <Bookmark size={18} strokeWidth={2} className={cn(saved && 'animate-pop fill-white')} />
            </button>
            <ShareButton recipeId={recipe.id} title={displayTitle} compact />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <h1 className="text-[30px] leading-[1.08] font-bold tracking-[-0.03em]">{displayTitle}</h1>
          <div className="mt-2 flex items-center gap-2 text-[13px] text-white/85">
            {recipe.ratingCount > 0 ? (
              <>
                <Stars value={recipe.avgRating} size={13} />
                <span className="tabular">
                  {lang === 'en' ? recipe.avgRating.toString() : recipe.avgRating.toString().replace('.', ',')} · {recipe.ratingCount.toLocaleString('vi-VN')} {t('lượt chấm', recipe.ratingCount === 1 ? 'rating' : 'ratings')}
                </span>
              </>
            ) : (
              <span>{t('Chưa có lượt chấm', 'No ratings yet')}</span>
            )}
            {recipe.source === 'web' && (
              <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline">
                <Globe size={13} strokeWidth={2} /> {t('Nguồn web', 'Web source')} <ExternalLink size={11} strokeWidth={2} />
              </a>
            )}
          </div>
        </div>
      </div>

      {recipe.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {recipe.tags.map((tag) => (
            <span key={tag} className="rounded-[8px] bg-brand px-2.5 py-1 text-[12px] font-medium text-white">
              {trTag(tag, lang)}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className={focusCls(focus, 'servings')}>
          <p className="text-[15px] font-semibold">{t('Khẩu phần', 'Servings')}</p>
          <div className="mt-2 flex items-center gap-2.5">
            <button type="button" aria-label={t('Giảm khẩu phần', 'Decrease servings')} onClick={() => onServings(Math.max(1, servings - 1))} className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-cream-deep">
              <Minus size={14} strokeWidth={2.2} />
            </button>
            <span key={servings} className="tabular animate-pop w-5 text-center text-[17px] font-semibold">
              {servings}
            </span>
            <button
              type="button"
              aria-label={t('Tăng khẩu phần', 'Increase servings')}
              onClick={() => onServings(Math.min(20, servings + 1))}
              data-guide="servings-plus"
              className={cn('flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand text-white', focusCls(focus, 'servings-plus'))}
            >
              <Plus size={14} strokeWidth={2.2} />
            </button>
          </div>
        </div>
        <div>
          <p className="text-[15px] font-semibold">{t('Thời gian nấu', 'Cooking time')}</p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-muted">
            <Clock size={14} strokeWidth={2} /> {recipe.cookMinutes} {t('phút', 'min')}
          </p>
        </div>
      </div>

      <div>
        <p className="text-[17px] font-bold tracking-[-0.01em]">{t('Dinh dưỡng mỗi phần', 'Nutrition per serving')}</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[
            { k: 'CAL', v: String(recipe.kcalPerServing), p: 1 },
            ...MACROS.map((m, i) => ({ k: lang === 'en' ? m.labelEn.toUpperCase() : m.label.toUpperCase(), v: `${recipe[m.key]}g`, p: macroKcal[i] / macroSum })),
          ].map((x) => (
            <div key={x.k} className="relative mx-auto flex aspect-square w-full max-w-[76px] flex-col items-center justify-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-brand-wash)" strokeWidth="2.6" />
                <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-brand)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray={`${Math.max(0.06, x.p) * 100.5} 100.5`} />
              </svg>
              <span className="text-[9px] font-semibold tracking-[0.08em] text-muted">{x.k}</span>
              <span className="tabular text-[15px] leading-tight font-bold text-brand-dark">{x.v}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex border-b border-ink/[0.08]" role="tablist" aria-label={t('Nội dung công thức', 'Recipe tabs')}>
          {(
            [
              ['ingredients', t(`Nguyên liệu (${recipe.ingredients.length})`, `Ingredients (${recipe.ingredients.length})`)],
              ['steps', t(`Cách nấu (${recipe.steps.length} bước)`, `Steps (${recipe.steps.length})`)],
            ] as Array<[Tab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                '-mb-px h-11 flex-1 border-b-2 text-[14px] font-semibold transition-all duration-300',
                tab === id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'ingredients' ? (
          <div key="ing" className="animate-fade-in mt-4 space-y-4">
            <div className="flex items-center justify-between px-1 text-[13px]">
              <span className="text-muted">
                {scaled ? (
                  <>
                    {t('Định lượng cho', 'Scaled for')} <span className="font-medium text-ink">{servings} {t('người', 'servings')}</span> · ×{formatAmount(factor)}
                  </>
                ) : (
                  `${t('Định lượng cho', 'Quantities for')} ${servings} ${t('người', 'servings')}`
                )}
              </span>
              <span className="tabular text-muted">
                {t('Đã có', 'Checked')} {checked.length}/{recipe.ingredients.length}
              </span>
            </div>
            {groups.map((g) => (
              <div key={g}>
                <p className="mb-2 px-1 text-[12px] font-medium tracking-wide text-muted uppercase">{trCategory(g, lang)}</p>
                <Card padding="none" className="divide-y divide-ink/[0.06]">
                  {recipe.ingredients
                    .filter((i) => i.group === g)
                    .map((ing) => {
                      const on = checked.includes(ing.name)
                      const ingDisplay = lang === 'en' ? ing.nameEn || ing.name : ing.name
                      const unitDisplay = lang === 'en' ? ing.unitEn || ing.unit : ing.unit
                      return (
                        <button
                          key={ing.name}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setChecked(on ? checked.filter((x) => x !== ing.name) : [...checked, ing.name])}
                          className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
                        >
                          <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all', on ? 'border-lime-deep bg-lime-deep text-ink' : 'border-ink/15')}>
                            {on && <Check size={13} strokeWidth={2.8} className="animate-pop" />}
                          </span>
                          <span
                            key={`${ing.name}-${servings}`}
                            className={cn('tabular w-[88px] shrink-0 text-[15px] font-semibold text-ink transition-opacity', scaled && 'animate-fade-in', on && 'line-through opacity-45')}
                          >
                            {formatAmount(ing.amount * factor)} <span className="font-normal text-muted">{unitDisplay}</span>
                          </span>
                          <span className={cn('flex-1 text-[15px] font-medium text-ink transition-opacity', on && 'line-through opacity-45')}>
                            {ingDisplay}
                            {ing.note && <span className="font-normal text-muted">, {ing.note}</span>}
                          </span>
                        </button>
                      )
                    })}
                </Card>
              </div>
            ))}
          </div>
        ) : (
          <div key="steps" className="animate-fade-in mt-4 space-y-4">
            <Card className="flex items-center gap-3">
              <IconBadge icon={BookOpen} tone="info" size={42} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{t('Nguồn công thức', 'Recipe source')}</p>
                <p className="truncate text-[15px] font-semibold">{recipe.sourceName}</p>
                <p className="text-[12px] text-muted">
                  {recipe.source === 'web'
                    ? t('AI tìm trên web · Savory đã kiểm tra dị ứng', 'Found on web by AI · Allergen checked')
                    : t('Đã được Savory chuẩn hoá định lượng', 'Standardized measurements by Savory')}
                </p>
              </div>
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium text-white"
              >
                {t('Xem gốc', 'View source')} <ExternalLink size={13} strokeWidth={2} />
              </a>
            </Card>
            <p className="px-1 text-[13px] text-muted">
              {recipe.steps.length} {t('bước · khoảng', 'steps · about')} <span className="tabular">{totalMinutes}</span> {t('phút', 'min')}
            </p>
            <ol className="space-y-2.5">
              {recipe.steps.map((s, i) => (
                <li key={i} className="flex gap-3.5 rounded-[20px] bg-white p-4 shadow-card">
                  <span className="tabular text-[22px] leading-none font-semibold tracking-[-0.03em] text-terra">{String(i + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-relaxed text-ink/90">{lang === 'en' ? s.textEn || s.text : s.text}</p>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[12px] font-medium text-muted">
                      <Clock size={12} strokeWidth={2} /> {s.minutes} {t('phút', 'min')}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <Card className={cn('text-center', focusCls(focus, 'rating'))}>
        <p className="text-[16px] font-semibold tracking-[-0.01em]">{t('Bạn thấy món này thế nào?', 'How did you like this dish?')}</p>
        <p className="mt-1 text-[13px] text-muted">{t('Mỗi lượt chấm giúp Savory hiểu khẩu vị nhà bạn.', 'Every rating helps Savory learn your family’s taste.')}</p>
        <div data-guide="rate" className="mx-auto mt-3 w-fit rounded-full">
        <Stars
          value={rating}
          onChange={(n) => {
            onRate(n)
            setRatingKey((k) => k + 1)
          }}
          size={30}
          focusIndex={focusStar}
        />
        </div>
        {rating >= 4 && (
          <div className="animate-fade-up mt-3 flex items-start gap-2 rounded-[16px] bg-herb-wash p-3 text-left">
            <Check size={16} strokeWidth={2.2} className="mt-0.5 shrink-0 text-herb" />
            <p className="text-[13px] leading-relaxed text-ink/80">
              {t(`Đã ghi nhớ ${rating} sao. Tuần sau Savory sẽ gợi ý thêm món ${(recipe.tags[0] ?? 'nhà làm').toLowerCase()}.`, `Saved ${rating}★. Next week Savory will recommend more dishes like this.`)}
            </p>
          </div>
        )}
        {rating > 0 && rating <= 3 && <FeedbackPanel key={ratingKey} stars={rating} onSubmit={onSubmitFeedback} />}
      </Card>
    </div>
  )
}
