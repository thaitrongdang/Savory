import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Ban, Brain, ChevronRight, Clock, Flame, Leaf, LogOut, Moon, PencilLine, RefreshCw, ShoppingBasket, Sparkles, Sun, Sunrise, ThumbsDown, ThumbsUp, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { MealSlot, PlanMeal, Profile, TasteProfile, WeeklyPlan } from '@/lib/types'
import { recipeById } from '@/data/mock'
import { tasteInsight } from '@/lib/planner'
import { Badge, Button, Card, Empty, MoneyText, ProgressRing, Stars } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trDayLong, trDayShort, trRecipeTitle, trSlot } from '@/lib/i18n/en'
import { DAY_SHORT, cn, formatAmount } from '@/lib/format'
import { todayDayIndex } from '@/lib/calendar'
import { AppHeader, SectionTitle, focusCls } from './parts'

const SLOT_ICON: Record<MealSlot, LucideIcon> = { sang: Sunrise, trua: Sun, toi: Moon }

interface Props {
  plan: WeeklyPlan
  profile: Profile
  selectedDay: number
  onSelectDay: (d: number) => void
  onOpenRecipe: (recipeId: string) => void
  ratings: Record<string, number>
  /** Traits learned from recipe feedback */
  traits?: string[]
  tasteProfile?: TasteProfile
  onRate: (recipeId: string, stars: number) => void
  onSwap: (mealId: string) => boolean | Promise<boolean>
  onCreateCart: () => void
  onChangePlan?: () => void
  headerRight?: ReactNode
  /** 0..1 — lets the demo animate the budget ring in. */
  ringProgress?: number
  focus?: string
}

function MealCard({
  meal,
  rating,
  onRate,
  onSwap,
  onOpen,
  focus,
  guide,
}: {
  meal: PlanMeal
  rating: number
  onRate: (n: number) => void
  onSwap: () => boolean | Promise<boolean>
  onOpen: () => void
  focus?: string
  /** First card on the day carries the guided-tour anchors. */
  guide?: boolean
}) {
  const { lang, t } = useLang()
  const r = recipeById(meal.recipeId)
  const title =
    lang === 'en'
      ? meal.recipeNameEn || r.titleEn || trRecipeTitle(r.id, r.title, lang)
      : meal.recipeName || r.title
  const reasonText = lang === 'en' ? meal.reasonEn || meal.reason : meal.reason
  const SlotIcon = SLOT_ICON[meal.slot]
  const [notice, setNotice] = useState<'ok' | 'fail' | null>(null)
  const [swapping, setSwapping] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const swap = async () => {
    if (swapping) return
    setSwapping(true)
    try {
      const ok = await onSwap()
      setNotice(ok ? 'ok' : 'fail')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setNotice(null), 2600)
    } finally {
      setSwapping(false)
    }
  }

  return (
    <article className={cn('overflow-hidden rounded-[24px] bg-white shadow-card', focusCls(focus, `meal-${meal.id}`))}>
      <button type="button" onClick={onOpen} className="group relative block aspect-[16/10] w-full overflow-hidden text-left" aria-label={title}>
        <img key={r.id} src={r.image} alt={title} className="animate-fade-in absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-black/10" />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1.5 text-[12px] font-medium text-white ring-1 ring-white/30 backdrop-blur-md">
          <SlotIcon size={13} strokeWidth={1.9} /> {trSlot(meal.slot, lang)}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-white px-2.5 py-1.5 text-[12px] font-semibold text-ink shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
          <MoneyText value={meal.cost} />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p key={r.id} className="animate-fade-in text-[19px] leading-[1.18] font-semibold tracking-[-0.02em]">
            {title}
          </p>
          <div className="mt-1.5 flex items-center gap-3 text-[13px] text-white/85">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} strokeWidth={1.8} /> {r.cookMinutes} {t('phút', 'min')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame size={13} strokeWidth={1.8} /> {meal.kcal} {t('kcal/suất', 'kcal/serving')}
            </span>
          </div>
        </div>
      </button>
      <div className="p-4">
        <div className="flex gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terra-wash text-terra">
            <Sparkles size={13} strokeWidth={1.8} />
          </span>
          <p className="text-[13px] leading-relaxed">
            <span className="font-medium">{t('Lý do AI chọn', 'Why AI picked this')}</span>
            <span key={reasonText} className="animate-fade-in block text-muted">
              {reasonText}
            </span>
          </p>
        </div>
        {notice && (
          <p className={cn('animate-fade-in mt-3 rounded-[12px] px-3 py-2 text-[12px] font-medium', notice === 'ok' ? 'bg-herb-wash text-herb' : 'bg-amber-wash text-amber')}>
            {notice === 'ok'
              ? t('Đã đổi món — tổng tuần vẫn trong ngân sách.', 'Meal swapped — weekly total stays within budget.')
              : t('Chưa có món thay thế phù hợp mà vẫn vừa ngân sách.', 'No other replacement fits your current budget cap.')}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/[0.06] pt-3">
          <Stars value={rating} onChange={onRate} size={15} className="-ml-1 shrink-0 gap-0" />
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void swap()}
              disabled={swapping}
              data-guide={guide ? 'swap' : undefined}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-cream px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors hover:bg-cream-deep disabled:opacity-60"
            >
              <RefreshCw size={12.5} strokeWidth={1.9} className={cn('shrink-0', swapping && 'animate-spin')} /> {swapping ? t('Đang đổi...', 'Swapping...') : t('Đổi món', 'Swap')}
            </button>
            <button
              type="button"
              onClick={onOpen}
              data-guide={guide ? 'open-recipe' : undefined}
              className="inline-flex h-8 shrink-0 items-center gap-0.5 pl-1 text-[12.5px] font-medium whitespace-nowrap text-terra"
            >
              {t('Công thức', 'Recipe')} <ChevronRight size={14} strokeWidth={1.9} className="shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

function TasteCard({
  profile,
  ratings,
  traits,
  tasteProfile,
}: {
  profile: Profile
  ratings: Record<string, number>
  traits: string[]
  tasteProfile?: TasteProfile
}) {
  const { lang, t: tr } = useLang()
  const insight = tasteInsight(profile, ratings, traits)
  const likedList =
    lang === 'en'
      ? tasteProfile?.aiLikedTagsEn?.length
        ? tasteProfile.aiLikedTagsEn
        : insight.liked
      : tasteProfile?.aiLikedTags?.length
        ? tasteProfile.aiLikedTags
        : insight.liked
  const dislikedList =
    lang === 'en'
      ? tasteProfile?.aiDislikedTagsEn?.length
        ? tasteProfile.aiDislikedTagsEn
        : insight.dislikes
      : tasteProfile?.aiDislikedTags?.length
        ? tasteProfile.aiDislikedTags
        : insight.dislikes
  const summaryText =
    lang === 'en'
      ? tasteProfile?.aiSummaryEn ||
        'Prefers quick Vietnamese home-style & air-fryer dishes, strictly blocks allergens, and continuously adapts from your star ratings.'
      : tasteProfile?.aiSummary || insight.summary

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-info-wash text-info">
          <Brain size={19} strokeWidth={1.6} />
        </span>
        <div>
          <p className="text-[16px] font-semibold tracking-[-0.01em]">{tr('AI hiểu bạn thế nào', 'How Savory AI knows your taste')}</p>
          <p className="text-[12px] text-muted">
            {tr(`Học từ hồ sơ và ${insight.ratedCount} lượt chấm sao`, `Learned from your profile & ${insight.ratedCount} star ratings`)}
          </p>
        </div>
      </div>
      <p className="text-[14px] leading-relaxed text-ink/80">{summaryText}</p>
      {likedList.length > 0 && (
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-herb">
            <ThumbsUp size={13} strokeWidth={1.8} /> {tr('Thích', 'Liked')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {likedList.map((x) => (
              <Badge key={x} tone="herb">
                {x}
              </Badge>
            ))}
          </div>
        </div>
      )}
      {(insight.allergies.length > 0 || dislikedList.length > 0) && (
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-alert">
            <ThumbsDown size={13} strokeWidth={1.8} /> {tr('Tránh', 'Avoided')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {insight.allergies.map((x) => (
              <Badge key={x} tone="alert" icon={<Ban size={11} strokeWidth={2} />}>
                {x}
              </Badge>
            ))}
            {dislikedList.map((x) => (
              <Badge key={x} tone="amber">
                {x}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

export function PlanScreen({ plan, profile, selectedDay, onSelectDay, onOpenRecipe, ratings, traits = [], tasteProfile, onRate, onSwap, onCreateCart, onChangePlan, headerRight, ringProgress = 1, focus }: Props) {
  const { lang, t } = useLang()
  const used = plan.budget > 0 ? plan.totalCost / plan.budget : 0
  const over = plan.savings < 0
  const dayMeals = plan.meals.filter((m) => m.day === selectedDay)
  const cookDays = new Set(plan.meals.map((m) => m.day))
  const todayIdx = todayDayIndex()
  const shownWeekLabel = lang === 'en' ? plan.weekLabel.replace(/^Tuần\s+/i, 'Week ') : plan.weekLabel

  return (
    <div className="pb-6">
      <AppHeader
        eyebrow={`${shownWeekLabel} · ${formatAmount(plan.portionsPerMeal)} ${t('suất/bữa', 'servings/meal')}`}
        title={t('Thực đơn tuần này', 'This Week’s Plan')}
        right={headerRight}
      />
      <div className="space-y-5 px-5">
        <Card className={cn('space-y-4', focusCls(focus, 'budget'))}>
          <div className="flex items-center gap-4">
            <ProgressRing value={Math.min(1, used) * ringProgress} size={96} stroke={9} color={over ? '#B45309' : '#15803D'}>
              <span className="tabular text-[20px] leading-none font-semibold tracking-[-0.02em]">{Math.round(used * ringProgress * 100)}%</span>
              <span className="mt-1 text-[11px] text-muted">{t('đã dùng', 'used')}</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-muted">{t('Chi phí dự kiến', 'Estimated cost')}</p>
              <p className="mt-0.5 text-[15px] leading-tight">
                <MoneyText value={plan.totalCost * ringProgress} animate className="text-[22px] font-semibold tracking-[-0.02em]" />
                <span className="text-muted"> / </span>
                <MoneyText value={plan.budget} className="text-muted" />
              </p>
              <div
                className={cn(
                  'mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-all duration-700',
                  over ? 'bg-amber-wash text-amber' : 'bg-herb-wash text-herb',
                  ringProgress < 1 ? 'translate-y-1 opacity-0' : 'opacity-100',
                  focusCls(focus, 'savings'),
                )}
              >
                {over ? <TriangleAlert size={13} strokeWidth={1.8} /> : <Leaf size={13} strokeWidth={1.8} />}
                {over ? t('Vượt', 'Over') : t('Dư dự kiến', 'Est. surplus')} <MoneyText value={Math.abs(plan.savings)} />
              </div>
            </div>
          </div>
          <div className="flex gap-2.5 rounded-[16px] bg-cream p-3">
            <Sparkles size={15} strokeWidth={1.7} className="mt-0.5 shrink-0 text-terra" />
            <p className="text-[13px] leading-relaxed text-ink/80">
              {lang === 'en'
                ? plan.summaryEn ||
                  `Savory selected ${plan.meals.length} balanced meals under your budget with 0% allergens, leaving ${Math.max(0, plan.savings).toLocaleString('en-US')}đ for savings.`
                : plan.summary}
            </p>
          </div>
          <div className="space-y-2">
            <Button block variant="primary" onClick={onCreateCart} data-guide="create-cart" icon={<ShoppingBasket size={16} strokeWidth={1.8} />}>
              {t('Tạo giỏ hàng siêu thị', 'Go to supermarket cart')}
            </Button>
            {onChangePlan && (
              <Button block variant="secondary" onClick={onChangePlan} icon={<PencilLine size={15} strokeWidth={1.8} />}>
                {t('Thay đổi kế hoạch tuần', 'Change your plan')}
              </Button>
            )}
          </div>
        </Card>

        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1" role="tablist" aria-label={t('Chọn ngày', 'Select day')}>
          {DAY_SHORT.map((d, i) => {
            const active = i === selectedDay
            const cooking = cookDays.has(i)
            const isToday = i === todayIdx
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDay(i)}
                className={cn(
                  'relative flex h-[64px] w-[46px] shrink-0 flex-col items-center justify-center rounded-full transition-all duration-300',
                  active ? 'bg-ink text-white' : 'bg-white text-ink shadow-card',
                  isToday && !active && 'ring-1.5 ring-terra/55',
                  !cooking && !active && 'opacity-50',
                  focusCls(focus, `day-${i}`),
                )}
              >
                <span className={cn('text-[11px]', active ? 'text-white/70' : 'text-muted')}>{trDayShort(i, lang)}</span>
                <span className="tabular text-[17px] font-semibold">{String(plan.dayNumbers[i]).padStart(2, '0')}</span>
                {cooking && <span className={cn('absolute bottom-1.5 h-1 w-1 rounded-full', active ? 'bg-terra' : 'bg-terra/60')} />}
              </button>
            )
          })}
        </div>

        <div>
          <SectionTitle
            aside={
              dayMeals.length > 0 && (
                <span className="text-[13px] text-muted">
                  <MoneyText value={dayMeals.reduce((s, m) => s + m.cost, 0)} /> · {dayMeals.length} {t('bữa', 'meals')}
                </span>
              )
            }
          >
            {trDayLong(selectedDay, lang)}
          </SectionTitle>
          <div key={selectedDay} className="animate-fade-up space-y-4">
            {dayMeals.length === 0 ? (
              <Card padding="none">
                <Empty
                  icon={Moon}
                  title={t('Hôm nay nhà mình nghỉ nấu', 'No cooking scheduled today')}
                  description={t('Ngày này không nằm trong lịch nấu. Bạn có thể thêm ngày nấu trong hồ sơ.', 'This day is off your schedule. Update your cooking days in Profile anytime.')}
                />
              </Card>
            ) : (
              dayMeals.map((m, i) => (
                <MealCard
                  key={m.id}
                  guide={i === 0}
                  meal={m}
                  rating={ratings[m.recipeId] ?? 0}
                  onRate={(n) => onRate(m.recipeId, n)}
                  onSwap={() => onSwap(m.id)}
                  onOpen={() => onOpenRecipe(m.recipeId)}
                  focus={focus}
                />
              ))
            )}
          </div>
        </div>

        <TasteCard profile={profile} ratings={ratings} traits={traits} tasteProfile={tasteProfile} />
      </div>
    </div>
  )
}

export function ProfileMenu({ name, onEdit, onRegenerate, onLogout }: { name: string; onEdit: () => void; onRegenerate: () => void; onLogout: () => void }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const item = 'flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[14px] hover:bg-cream'
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t('Tài khoản', 'Account')}
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-[14px] font-medium text-white"
      >
        {name.slice(0, 2).toUpperCase()}
      </button>
      {open && (
        <>
          <button type="button" aria-label={t('Đóng menu', 'Close menu')} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className="animate-fade-in absolute top-12 right-0 z-40 w-[220px] rounded-[18px] bg-white p-1.5 shadow-float">
            <button type="button" className={item} onClick={() => (setOpen(false), onEdit())}>
              <PencilLine size={16} strokeWidth={1.7} /> {t('Hồ sơ cá nhân', 'Edit profile')}
            </button>
            <button type="button" className={item} onClick={() => (setOpen(false), onRegenerate())}>
              <RefreshCw size={16} strokeWidth={1.7} /> {t('Tạo lại thực đơn', 'Regenerate plan')}
            </button>
            <button type="button" className={cn(item, 'text-alert')} onClick={() => (setOpen(false), onLogout())}>
              <LogOut size={16} strokeWidth={1.7} /> {t('Đăng xuất', 'Sign out')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
