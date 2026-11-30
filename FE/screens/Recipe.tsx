'use client'

import { useEffect, useRef, useState } from 'react'
import { Bookmark, BookOpen, Check, ChevronLeft, Clock, ExternalLink, Flame, Globe, Minus, Plus, Send, Share2, Sparkles } from 'lucide-react'
import type { Recipe } from '@/lib/types'
import { FEEDBACK_REASONS } from '@/data/mock'
import { Badge, Button, Card, IconBadge, Stars } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trCategory, trRecipeTitle } from '@/lib/i18n/en'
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

function ShareButton({ recipeId, title }: { recipeId: string; title: string }) {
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
      <div className="relative -mx-2 min-h-[380px] overflow-hidden rounded-[34px] bg-sand px-5 pt-4 pb-6">
        <img
          src={recipe.image}
          alt={displayTitle}
          className="absolute top-[108px] -right-[74px] h-[260px] w-[260px] rounded-full object-cover shadow-[0_24px_40px_-18px_rgba(60,40,10,0.55)] ring-[10px] ring-white/70"
        />
        <div className="relative flex items-center justify-between">
          <button type="button" onClick={onBack} aria-label={t('Quay lại', 'Back')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white">
            <ChevronLeft size={20} strokeWidth={1.8} />
          </button>
          {recipe.source === 'web' && (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-medium text-info"
            >
              <Globe size={13} strokeWidth={2} /> {t('AI tìm trên web', 'AI web recipe')} <ExternalLink size={12} strokeWidth={2} />
            </a>
          )}
        </div>
        <h1 className="relative mt-5 max-w-[62%] text-[29px] leading-[1.12] font-medium tracking-[-0.03em]">{displayTitle}</h1>
        <div className="relative mt-5 space-y-3.5">
          {[
            { v: recipe.kcalPerServing, u: '', l: 'kcal', bar: 'bg-lime-deep' },
            { v: recipe.proteinG, u: 'g', l: t('Đạm', 'Protein'), bar: 'bg-mint-deep' },
            { v: recipe.carbsG, u: 'g', l: t('Tinh bột', 'Carbs'), bar: 'bg-ink/25' },
            { v: recipe.cookMinutes, u: '', l: t('phút', 'min'), bar: 'bg-sand-deep' },
          ].map((x) => (
            <div key={x.l} className="flex items-center gap-3">
              <span className={cn('h-9 w-1.5 rounded-full', x.bar)} />
              <p className="tabular text-[26px] leading-none font-medium tracking-[-0.02em]">
                {x.v}
                {x.u && <span className="text-[16px] font-normal">{x.u}</span>}
                <span className="ml-1.5 text-[14px] font-normal text-ink/55">{x.l}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="relative mt-5 flex items-center gap-2 text-[13px] text-ink/65">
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
          {recipe.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium text-ink/75">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          className={cn(
            'inline-flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-medium transition-all active:scale-[0.97]',
            saved ? 'bg-[#141414] text-white' : 'bg-white text-ink',
          )}
        >
          <Bookmark size={17} strokeWidth={1.8} className={cn(saved && 'animate-pop fill-white')} />
          {saved ? t('Đã lưu món', 'Saved') : t('Lưu món', 'Save')}
        </button>
        <ShareButton recipeId={recipe.id} title={displayTitle} />
      </div>

      <Card padding="none" className="grid grid-cols-3 divide-x divide-ink/[0.06]">
        <div className={cn('flex flex-col items-center px-2 py-3.5', focusCls(focus, 'servings'))}>
          <span className="text-[11px] text-muted">{t('Khẩu phần', 'Servings')}</span>
          <div className="mt-1.5 flex items-center gap-1.5">
            <button type="button" aria-label={t('Giảm khẩu phần', 'Decrease servings')} onClick={() => onServings(Math.max(1, servings - 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-cream">
              <Minus size={13} strokeWidth={2} />
            </button>
            <span key={servings} className="tabular animate-pop w-5 text-center text-[19px] font-semibold">
              {servings}
            </span>
            <button
              type="button"
              aria-label={t('Tăng khẩu phần', 'Increase servings')}
              onClick={() => onServings(Math.min(20, servings + 1))}
              data-guide="servings-plus"
              className={cn('flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white', focusCls(focus, 'servings-plus'))}
            >
              <Plus size={13} strokeWidth={2} />
            </button>
          </div>
        </div>
        <div className="flex flex-col items-center px-2 py-3.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <Clock size={11} strokeWidth={2} /> {t('Thời gian', 'Cook time')}
          </span>
          <span className="tabular mt-1.5 text-[19px] font-semibold">{recipe.cookMinutes}</span>
          <span className="text-[11px] text-muted">{t('phút', 'min')}</span>
        </div>
        <div className="flex flex-col items-center px-2 py-3.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <Flame size={11} strokeWidth={2} /> {t('Năng lượng', 'Energy')}
          </span>
          <span className="tabular mt-1.5 text-[19px] font-semibold">{recipe.kcalPerServing}</span>
          <span className="text-[11px] text-muted">{t('kcal / phần', 'kcal / serving')}</span>
        </div>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <p className="text-[15px] font-semibold tracking-[-0.01em]">{t('Dinh dưỡng mỗi phần', 'Nutrition per serving')}</p>
          <span className="tabular text-[13px] text-muted">{recipe.kcalPerServing} kcal</span>
        </div>
        <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Macros">
          {MACROS.map((m, i) => (
            <span key={m.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(macroKcal[i] / macroSum) * 100}%`, background: m.color }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {MACROS.map((m, i) => (
            <div key={m.key}>
              <span className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
                {lang === 'en' ? m.labelEn : m.label}
              </span>
              <span className="tabular text-[16px] font-semibold">
                {recipe[m.key]}g <span className="text-[12px] font-normal text-muted">{Math.round((macroKcal[i] / macroSum) * 100)}%</span>
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div>
        <div className="flex rounded-full bg-cream-deep p-1" role="tablist" aria-label={t('Nội dung công thức', 'Recipe tabs')}>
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
                'h-10 flex-1 rounded-full text-[14px] font-medium transition-all duration-300',
                tab === id ? 'bg-[#141414] text-white' : 'text-muted hover:text-ink',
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
                {t('Xem gốc', 'Source')} <ExternalLink size={13} strokeWidth={2} />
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
