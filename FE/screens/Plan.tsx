import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Ban, CalendarDays, ChevronRight, Clock, Flame, Leaf, LogOut, Moon, PencilLine, RefreshCw, ShoppingBasket, Sparkles, Sun, Sunrise, ThumbsDown, ThumbsUp, TriangleAlert, Wallet, type LucideIcon } from 'lucide-react'
import type { MealSlot, PlanMeal, Profile, TasteProfile, WeeklyPlan } from '@/lib/types'
import { recipeById } from '@/data/mock'
import { tasteInsight } from '@/lib/planner'
import { Badge, Button, Card, Empty, MoneyText, ProgressRing, Stars } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trAllergen, trDayLong, trDayShort, trMealReason, trRecipeTitle, trSlot, trTasteTag } from '@/lib/i18n/en'
import { DAY_SHORT, cn, formatAmount } from '@/lib/format'
import { todayDayIndex } from '@/lib/calendar'
import { AppHeader, SectionTitle, focusCls } from './parts'
import { InfoDot } from '@/components/guide/Guide'
import { dayLongOf, dayNumberOf, dayShortOf, todayIso } from '@/lib/cookDates'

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
  /** Mở lịch tháng (các tuần đã lên thực đơn) */
  onOpenCalendar?: () => void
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
  const reasonText = trMealReason(meal.reason, meal.reasonEn, lang)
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
    <article className={cn('rounded-[22px] bg-white p-3 shadow-card', focusCls(focus, `meal-${meal.id}`))}>
      <div className="flex gap-3.5">
        <button type="button" onClick={onOpen} className="group relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[18px]" aria-label={title}>
          <img key={r.id} src={r.image} alt={title} className="animate-fade-in absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
        </button>
        <div className="min-w-0 flex-1 py-0.5">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.06em] text-brand uppercase">
            <SlotIcon size={12} strokeWidth={2.2} /> {trSlot(meal.slot, lang)}
          </p>
          <button type="button" onClick={onOpen} className="mt-0.5 block text-left">
            <span key={r.id} className="animate-fade-in line-clamp-2 text-[16px] leading-[1.25] font-semibold tracking-[-0.01em]">
              {title}
            </span>
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} strokeWidth={2} /> {r.cookMinutes} {t('phút', 'min')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame size={12} strokeWidth={2} /> {meal.kcal} kcal
            </span>
            <MoneyText value={meal.cost} className="font-semibold text-ink" />
          </div>
        </div>
      </div>

      <p key={reasonText} className="animate-fade-in mt-3 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
        {reasonText}
      </p>
      {notice && (
        <p className={cn('animate-fade-in mt-2.5 rounded-[12px] px-3 py-2 text-[12px] font-medium', notice === 'ok' ? 'bg-brand-wash text-brand-dark' : 'bg-amber-wash text-amber')}>
          {notice === 'ok'
            ? t('Đã đổi món — tổng tuần vẫn trong ngân sách.', 'Meal swapped — weekly total stays within budget.')
            : t('Chưa có món thay thế phù hợp mà vẫn vừa ngân sách.', 'No other replacement fits your current budget cap.')}
        </p>
      )}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-ink/[0.06] pt-2.5">
        <Stars value={rating} onChange={onRate} size={15} className="-ml-1 shrink-0 gap-0" />
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => void swap()}
            disabled={swapping}
            data-guide={guide ? 'swap' : undefined}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium whitespace-nowrap text-ink/70 transition-colors hover:bg-cream disabled:opacity-60"
          >
            <RefreshCw size={13} strokeWidth={2} className={cn(swapping && 'animate-spin')} /> {swapping ? t('Đang đổi...', 'Swapping...') : t('Đổi món', 'Swap')}
          </button>
          <button
            type="button"
            onClick={onOpen}
            data-guide={guide ? 'open-recipe' : undefined}
            className="inline-flex h-8 items-center gap-0.5 pl-1 text-[13px] font-semibold whitespace-nowrap text-brand transition-colors hover:text-brand-dark"
          >
            {t('Công thức', 'Recipe')} <ChevronRight size={14} strokeWidth={2} />
          </button>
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
        <div>
          <p className="text-[19px] font-medium tracking-[-0.02em]">{tr('AI hiểu bạn thế nào', 'How Savory AI knows your taste')}</p>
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
                {trTasteTag(x, lang)}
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
                {trAllergen(x, lang)}
              </Badge>
            ))}
            {dislikedList.map((x) => (
              <Badge key={x} tone="amber">
                {trTasteTag(x, lang)}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

export function PlanScreen({ plan, profile, selectedDay, onSelectDay, onOpenRecipe, ratings, traits = [], tasteProfile, onRate, onSwap, onCreateCart, onOpenCalendar, onChangePlan, headerRight, ringProgress = 1, focus }: Props) {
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
        eyebrow={
          <>
            {t('Xin chào', 'Hello')}, <span className="font-semibold text-ink">{profile.displayName.split(' ').slice(-1)[0]}</span>
            <span className="text-muted"> · {shownWeekLabel}</span>
          </>
        }
        title={t('Thực đơn tuần này', 'This Week’s Plan')}
        right={headerRight}
      />
      <div className="space-y-5 px-5">
        <section data-guide="plan-cost" className={cn('rounded-[24px] bg-white p-5 shadow-card', focusCls(focus, 'budget'))}>
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-semibold text-ink">{t('Chi phí đi chợ dự kiến', 'Estimated grocery cost')}</p>
            <InfoDot topic="plan-cost" />
          </div>
          <p className="mt-1 leading-none">
            <MoneyText value={plan.totalCost * ringProgress} animate className="tabular text-[30px] font-bold tracking-[-0.03em]" />
          </p>
          <p className="mt-1.5 text-[13px] text-ink/75">
            {t('Ngân sách tuần', 'Weekly budget')} <MoneyText value={plan.budget} className="font-semibold text-ink" />
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-deep">
            <div className={cn('h-full rounded-full transition-all duration-700', over ? 'bg-amber' : 'bg-brand')} style={{ width: `${Math.min(1, used) * ringProgress * 100}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className={cn('rounded-[16px] py-2.5 transition-all duration-700', over ? 'bg-amber-wash' : 'bg-brand-wash', ringProgress < 1 ? 'opacity-0' : 'opacity-100', focusCls(focus, 'savings'))}>
              <MoneyText value={Math.abs(plan.savings)} className={cn('tabular block text-[15px] font-bold', over ? 'text-amber' : 'text-brand-dark')} />
              <span className="text-[11px] text-muted">{over ? t('Vượt ngân sách', 'Over budget') : t('Dư để tiết kiệm', 'Left to save')}</span>
            </div>
            <div className="rounded-[16px] bg-cream py-2.5">
              <span className="tabular block text-[15px] font-bold">{plan.meals.length}</span>
              <span className="text-[11px] text-muted">{t('Bữa nấu', 'Meals')}</span>
            </div>
            <div className="rounded-[16px] bg-cream py-2.5">
              <span className="tabular block text-[15px] font-bold">{Math.round(used * ringProgress * 100)}%</span>
              <span className="text-[11px] text-muted">{t('Ngân sách', 'Budget')}</span>
            </div>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            {lang === 'en'
              ? plan.summaryEn ||
                `Savory selected ${plan.meals.length} balanced meals under your budget with 0% allergens, leaving ${Math.max(0, plan.savings).toLocaleString('en-US')}đ for savings.`
              : plan.summary}
          </p>
          <Button block size="lg" variant="primary" onClick={onCreateCart} data-guide="create-cart" className="mt-4" icon={<ShoppingBasket size={17} strokeWidth={1.9} />}>
            {t('Tạo giỏ hàng siêu thị', 'Build supermarket cart')}
          </Button>
          {onChangePlan && (
            <Button block size="lg" variant="soft" onClick={onChangePlan} data-guide="change-plan" className="mt-2" icon={<PencilLine size={16} strokeWidth={1.9} />}>
              {t('Thay đổi kế hoạch tuần', 'Change your weekly plan')}
            </Button>
          )}
        </section>

        {onOpenCalendar && (
          <div className="-mb-1 flex items-center justify-between">
            <p className="text-[13px] font-semibold">{shownWeekLabel}</p>
            <button
              type="button"
              onClick={onOpenCalendar}
              data-guide="plan-calendar"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-wash px-3 text-[13px] font-semibold text-brand-dark"
            >
              <CalendarDays size={14} strokeWidth={2.2} />
              {lang === 'en' ? t('Month', 'Month') : `Tháng ${new Date(Date.now() + 7 * 3600_000).getUTCMonth() + 1}`}
            </button>
          </div>
        )}
        <div data-guide="plan-days" className="no-scrollbar -mx-5 flex justify-between gap-1 overflow-x-auto rounded-none px-5 py-1" role="tablist" aria-label={t('Chọn ngày', 'Select day')}>
          {(plan.dates
            ? plan.dates.map((iso, i) => ({ key: iso, i, short: dayShortOf(iso, lang), num: dayNumberOf(iso), isToday: iso === todayIso() }))
            : DAY_SHORT.map((d, i) => ({ key: d, i, short: trDayShort(i, lang), num: plan.dayNumbers[i], isToday: i === todayIdx }))
          ).map(({ key: d, i, short, num, isToday }) => {
            const active = i === selectedDay
            const cooking = cookDays.has(i)
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDay(i)}
                className={cn(
                  'relative flex w-[44px] shrink-0 flex-col items-center gap-1.5 pb-2 transition-all duration-300',
                  !cooking && !active && 'opacity-45',
                  focusCls(focus, `day-${i}`),
                )}
              >
                <span className={cn('text-[11px] font-medium', active ? 'text-brand' : 'text-muted')}>{short}</span>
                <span
                  className={cn(
                    'tabular flex h-10 w-10 items-center justify-center rounded-full text-[16px] font-semibold transition-colors',
                    active ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(232,76,43,0.8)]' : isToday ? 'text-brand ring-1.5 ring-brand/50' : 'text-ink',
                  )}
                >
                  {num}
                </span>
                {cooking && <span className={cn('absolute bottom-0 h-1 w-1 rounded-full', active ? 'bg-brand' : 'bg-ink/25')} />}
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
            <span className="inline-flex items-center gap-1.5">
              {plan.dates?.[selectedDay] ? dayLongOf(plan.dates[selectedDay], lang) : trDayLong(selectedDay, lang)}
              <InfoDot topic="plan-days" />
            </span>
          </SectionTitle>
          <div key={selectedDay} className="animate-fade-up space-y-3">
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
