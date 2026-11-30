import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Ban, ChevronRight, Clock, Flame, Leaf, LogOut, Moon, PencilLine, RefreshCw, ShoppingBasket, Sparkles, Sun, Sunrise, ThumbsDown, ThumbsUp, TriangleAlert, Wallet, type LucideIcon } from 'lucide-react'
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
    <article className={cn('rounded-[30px] bg-white p-2 shadow-card', focusCls(focus, `meal-${meal.id}`))}>
      <div className="relative">
        <button type="button" onClick={onOpen} className="group relative block aspect-[4/3.4] w-full overflow-hidden rounded-[24px] text-left" aria-label={title}>
          <img key={r.id} src={r.image} alt={title} className="animate-fade-in absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-ink">
            <SlotIcon size={13} strokeWidth={1.9} /> {trSlot(meal.slot, lang)}
          </span>
          <div className="absolute inset-x-0 bottom-0 py-4 pr-20 pl-4 text-white">
            <p key={r.id} className="animate-fade-in text-[21px] leading-[1.15] font-medium tracking-[-0.02em]">
              {title}
            </p>
            <p className="mt-1 text-[13px] text-white/80">{t('Bấm để xem công thức', 'Tap to see the recipe')}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => void swap()}
          disabled={swapping}
          data-guide={guide ? 'swap' : undefined}
          aria-label={t('Đổi món khác', 'Swap meal')}
          title={t('Đổi món khác', 'Swap meal')}
          className="absolute right-3 bottom-3 flex h-13 w-13 items-center justify-center rounded-full bg-white text-ink shadow-[0_6px_16px_rgba(0,0,0,0.18)] transition-transform active:scale-95 disabled:opacity-70"
        >
          <RefreshCw size={19} strokeWidth={1.9} className={cn(swapping && 'animate-spin')} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 px-3 pt-4 pb-1">
        <Stat value={<MoneyText value={meal.cost} />} label={t('Chi phí', 'Cost')} bar="bg-sand-deep" />
        <Stat value={meal.kcal} unit="kcal" label={t('Mỗi suất', 'Per serving')} bar="bg-lime-deep" />
        <Stat value={r.cookMinutes} unit={t('phút', 'min')} label={t('Thời gian nấu', 'Cook time')} bar="bg-mint-deep" />
      </div>

      <div className="px-3 pt-3 pb-2">
        <p key={reasonText} className="animate-fade-in text-[13px] leading-relaxed text-muted">
          {reasonText}
        </p>
        {notice && (
          <p className={cn('animate-fade-in mt-3 rounded-[14px] px-3 py-2 text-[12px] font-medium', notice === 'ok' ? 'bg-lime text-ink' : 'bg-amber-wash text-amber')}>
            {notice === 'ok'
              ? t('Đã đổi món — tổng tuần vẫn trong ngân sách.', 'Meal swapped — weekly total stays within budget.')
              : t('Chưa có món thay thế phù hợp mà vẫn vừa ngân sách.', 'No other replacement fits your current budget cap.')}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/[0.06] pt-3">
          <Stars value={rating} onChange={onRate} size={15} className="-ml-1 shrink-0 gap-0" />
          <button
            type="button"
            onClick={onOpen}
            data-guide={guide ? 'open-recipe' : undefined}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-cream px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors hover:bg-cream-deep"
          >
            {t('Công thức', 'Recipe')} <ChevronRight size={14} strokeWidth={1.9} className="shrink-0" />
          </button>
        </div>
      </div>
    </article>
  )
}

/** Số to + đơn vị nhỏ màu xám + nhãn + vạch màu bên dưới. */
function Stat({ value, unit, label, bar }: { value: ReactNode; unit?: string; label: string; bar: string }) {
  return (
    <div className="min-w-0">
      <p className="tabular truncate text-[19px] leading-none font-medium tracking-[-0.02em]">
        {value}
        {unit && <span className="ml-0.5 text-[12px] font-normal text-muted">{unit}</span>}
      </p>
      <p className="mt-1.5 truncate text-[12px] text-muted">{label}</p>
      <span className={cn('mt-2 block h-1.5 w-full max-w-[72px] rounded-full', bar)} />
    </div>
  )
}

/** Ô số liệu tông pastel, cuộn ngang. */
function Tile({ tone, title, icon, caption, children, className }: { tone: string; title: string; icon: ReactNode; caption: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex h-[150px] w-[148px] shrink-0 flex-col justify-between rounded-[26px] p-4', tone, className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-medium tracking-[-0.01em]">{title}</p>
        <span className="text-ink/70">{icon}</span>
      </div>
      <div>
        <p className="text-[11px] text-ink/55">{caption}</p>
        <p className="tabular mt-1 text-[20px] leading-none font-medium tracking-[-0.02em]">{children}</p>
      </div>
    </div>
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
        <div className={cn('no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5', focusCls(focus, 'budget'))}>
          <Tile tone="bg-white" title={t('Chi phí', 'Cost')} icon={<ShoppingBasket size={18} strokeWidth={1.7} />} caption={t('Dự kiến cả tuần', 'Est. this week')}>
            <MoneyText value={plan.totalCost * ringProgress} animate />
          </Tile>
          <Tile
            tone={over ? 'bg-amber-wash' : 'bg-lime'}
            title={over ? t('Vượt', 'Over') : t('Dư ra', 'Surplus')}
            icon={over ? <TriangleAlert size={18} strokeWidth={1.7} /> : <Leaf size={18} strokeWidth={1.7} />}
            caption={over ? t('So với ngân sách', 'Above budget') : t('Để dành tiết kiệm', 'To your savings')}
            className={cn('transition-all duration-700', ringProgress < 1 ? 'translate-y-1 opacity-0' : 'opacity-100', focusCls(focus, 'savings'))}
          >
            <MoneyText value={Math.abs(plan.savings)} />
          </Tile>
          <Tile tone="bg-sand" title={t('Ngân sách', 'Budget')} icon={<Wallet size={18} strokeWidth={1.7} />} caption={`${Math.round(used * ringProgress * 100)}% ${t('đã dùng', 'used')}`}>
            <MoneyText value={plan.budget} />
          </Tile>
        </div>

        <p className="text-[14px] leading-relaxed text-ink/75">
          {lang === 'en'
            ? plan.summaryEn ||
              `Savory selected ${plan.meals.length} balanced meals under your budget with 0% allergens, leaving ${Math.max(0, plan.savings).toLocaleString('en-US')}đ for savings.`
            : plan.summary}
        </p>
        <div className="flex gap-2">
          <Button block size="lg" variant="primary" onClick={onCreateCart} data-guide="create-cart" icon={<ShoppingBasket size={17} strokeWidth={1.8} />}>
            {t('Tạo giỏ hàng siêu thị', 'Build supermarket cart')}
          </Button>
          {onChangePlan && (
            <Button size="lg" variant="secondary" onClick={onChangePlan} aria-label={t('Thay đổi kế hoạch tuần', 'Change your plan')} title={t('Thay đổi kế hoạch tuần', 'Change your plan')} className="w-14 shrink-0 px-0">
              <PencilLine size={17} strokeWidth={1.8} />
            </Button>
          )}
        </div>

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
                  'relative flex h-[68px] w-[50px] shrink-0 flex-col items-center justify-center rounded-[20px] transition-all duration-300',
                  active ? 'bg-[#141414] text-white' : 'bg-white text-ink',
                  isToday && !active && 'ring-1.5 ring-terra/55',
                  !cooking && !active && 'opacity-50',
                  focusCls(focus, `day-${i}`),
                )}
              >
                <span className={cn('text-[11px]', active ? 'text-white/70' : 'text-muted')}>{trDayShort(i, lang)}</span>
                <span className="tabular text-[18px] font-medium">{String(plan.dayNumbers[i]).padStart(2, '0')}</span>
                {cooking && <span className={cn('absolute bottom-2 h-1 w-1 rounded-full', active ? 'bg-lime-deep' : 'bg-ink/30')} />}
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
