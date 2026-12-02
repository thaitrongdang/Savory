'use client'

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

/**
 * Hướng dẫn trong app.
 * - Tutorial cho người mới: lần lượt soi sáng từng nút/thẻ, xung quanh tối lại, có "Bỏ qua hướng dẫn".
 * - Nút (i) cạnh tiêu đề: xem lại hướng dẫn của đúng phần đó (cùng kiểu soi sáng, một bước).
 * Mỗi phần cần hướng dẫn gắn `data-guide="<topic>"`; nội dung nằm trong GUIDE_TOPICS.
 */
export interface GuideTopic {
  title: string
  titleEn: string
  body: string
  bodyEn: string
}

export const GUIDE_TOPICS: Record<string, GuideTopic> = {
  'onb-progress': {
    title: 'Năm bước lên thực đơn',
    titleEn: 'Five steps to your plan',
    body: 'Savory hỏi 5 điều: số người ăn, lịch nấu, khẩu vị, đồ có sẵn và ngân sách. Thanh này cho biết bạn đang ở bước nào.',
    bodyEn: 'Savory asks 5 things: household, schedule, taste, pantry and budget. This bar shows where you are.',
  },
  'onb-form': {
    title: 'Trả lời từng câu',
    titleEn: 'Answer each question',
    body: 'Chọn hoặc nhập thông tin ở đây. Dị ứng bị chặn tuyệt đối, món không thích sẽ được hạn chế.',
    bodyEn: 'Pick or type your answers here. Allergies are hard-blocked; dislikes are avoided.',
  },
  'onboarding-cta': {
    title: 'Sang bước tiếp',
    titleEn: 'Go to the next step',
    body: 'Xong mỗi bước thì bấm đây. Ở bước cuối, Savory AI lên thực đơn 7 ngày vừa ngân sách của bạn.',
    bodyEn: 'Tap here after each step. On the last one, Savory AI builds a 7-day plan within your budget.',
  },
  'plan-cost': {
    title: 'Chi phí đi chợ dự kiến',
    titleEn: 'Estimated grocery cost',
    body: 'Tổng tiền mua đủ nguyên liệu cả tuần ở siêu thị rẻ hơn. Phần còn lại so với ngân sách được chuyển vào sổ tiết kiệm MoMo của bạn.',
    bodyEn: 'What the whole week’s ingredients cost at the cheaper store. Whatever is left of your budget goes to your MoMo savings.',
  },
  'create-cart': {
    title: 'Tạo giỏ hàng siêu thị',
    titleEn: 'Build the supermarket cart',
    body: 'Savory gom nguyên liệu cả tuần, so giá Co.op Online và GO! rồi chọn nơi rẻ hơn. Bạn thanh toán bằng VietQR.',
    bodyEn: 'Savory gathers the week’s ingredients, compares Co.op Online and GO!, and picks the cheaper store. You pay with VietQR.',
  },
  'change-plan': {
    title: 'Thay đổi kế hoạch tuần',
    titleEn: 'Change your weekly plan',
    body: 'Sửa số người ăn, lịch nấu, khẩu vị hay ngân sách. Savory lên lại thực đơn theo thông tin mới.',
    bodyEn: 'Edit household size, schedule, taste or budget. Savory rebuilds the menu from your new answers.',
  },
  'plan-days': {
    title: 'Chọn ngày trong tuần',
    titleEn: 'Pick a day',
    body: 'Bấm vào một ngày để xem các bữa của ngày đó. Chấm nhỏ bên dưới là ngày có nấu.',
    bodyEn: 'Tap a day to see its meals. A small dot marks days with cooking.',
  },
  'plan-calendar': {
    title: 'Lịch tháng',
    titleEn: 'Month calendar',
    body: 'Xem cả tháng: chấm màu là các bữa đã lên thực đơn. Bấm một ngày để xem món, tổng dinh dưỡng và đổi thực đơn ngày đó.',
    bodyEn: 'See the whole month: coloured dots are planned meals. Tap a day to see its dishes, nutrition totals and swap that day.',
  },
  swap: {
    title: 'Đổi món',
    titleEn: 'Swap a meal',
    body: 'Không thích món này? Bấm Đổi món, Savory chọn món khác hợp khẩu vị mà tổng tuần vẫn trong ngân sách.',
    bodyEn: 'Not feeling it? Tap Swap and Savory picks another dish that fits your taste and keeps the week on budget.',
  },
  tabbar: {
    title: 'Các mục chính',
    titleEn: 'Main sections',
    body: 'Thực đơn, Công thức, Giỏ hàng, Ví tiết kiệm và Tài khoản. Bấm (i) cạnh tiêu đề bất kỳ lúc nào để xem lại hướng dẫn.',
    bodyEn: 'Plan, Recipes, Cart, Savings wallet and Account. Tap (i) next to a heading anytime to see its guide again.',
  },
  'ai-steps': {
    title: 'Savory AI đang làm gì?',
    titleEn: 'What is Savory AI doing?',
    body: 'Mỗi dòng là một bước thật trên máy chủ. Bước đang chạy sáng lên, xong thì tối đi và ghi số giây đã mất. Đồng hồ tính từ lúc gửi yêu cầu.',
    bodyEn: 'Each row is a real step on the server. The running step lights up; finished steps dim and show how long they took. The clock starts when you send the request.',
  },
  'cart-compare': {
    title: 'So giá hai siêu thị',
    titleEn: 'Compare two stores',
    body: 'Cùng giỏ nguyên liệu, giá thật ở Co.op Online và GO!. Savory chọn sẵn nơi rẻ hơn; bấm để đổi nếu bạn muốn.',
    bodyEn: 'The same basket priced at Co.op Online and GO!. Savory preselects the cheaper one; tap to switch.',
  },
  'recipes-search': {
    title: 'Tìm công thức',
    titleEn: 'Search recipes',
    body: 'Gõ tên món hoặc nguyên liệu, có dấu hay không dấu đều được.',
    bodyEn: 'Type a dish or ingredient, with or without Vietnamese accents.',
  },
  'recipes-filters': {
    title: 'Lọc nhanh',
    titleEn: 'Quick filters',
    body: 'Xem món trong thực đơn, món đã lưu, hoặc món nấu ngay được với đồ nhà đang có.',
    bodyEn: 'See dishes in your plan, saved ones, or what you can cook with your pantry.',
  },
  checkout: {
    title: 'Thanh toán VietQR',
    titleEn: 'Pay with VietQR',
    body: 'Bỏ chọn món nhà đã có rồi bấm đây. Quét mã bằng MoMo để thanh toán, đơn được xác nhận tự động (bản thử dùng sandbox SePay).',
    bodyEn: 'Untick what you already have, then tap here. Pay by scanning with MoMo and the order is confirmed automatically (the pilot uses a SePay sandbox).',
  },
  'wallet-savings': {
    title: 'Sổ tiết kiệm',
    titleEn: 'Savings',
    body: 'Phần dư sau mỗi tuần đi chợ được chuyển vào sổ tiết kiệm MoMo của bạn cho tới khi đủ mục tiêu. Savory không giữ tiền.',
    bodyEn: 'Each week’s leftover budget moves into your MoMo savings until you reach your goal. Savory never holds your money.',
  },
}

/** Một bước hướng dẫn; `path` = màn cần mở trước khi soi (tutorial tự chuyển màn). */
export interface TourStep {
  topic: string
  path?: string
}

/** Giai đoạn 1 — lúc tạo plan (khai báo 5 bước). */
export const ONBOARDING_TOUR: TourStep[] = [{ topic: 'onb-progress' }, { topic: 'onb-form' }, { topic: 'onboarding-cta' }]
/** Giai đoạn 2 — giao diện chính (Thực đơn), rồi giai đoạn 3 — các màn phụ. */
export const MAIN_TOUR: TourStep[] = [
  { topic: 'plan-cost', path: '/workspace/plan' },
  { topic: 'create-cart', path: '/workspace/plan' },
  { topic: 'change-plan', path: '/workspace/plan' },
  { topic: 'plan-days', path: '/workspace/plan' },
  { topic: 'plan-calendar', path: '/workspace/plan' },
  { topic: 'swap', path: '/workspace/plan' },
  { topic: 'tabbar', path: '/workspace/plan' },
  { topic: 'recipes-search', path: '/workspace/recipes' },
  { topic: 'recipes-filters', path: '/workspace/recipes' },
  { topic: 'cart-compare', path: '/workspace/cart' },
  { topic: 'checkout', path: '/workspace/cart' },
  { topic: 'wallet-savings', path: '/workspace/wallet' },
]
/** Giữ tên cũ cho chỗ khác đang dùng. */
export const PLAN_TOUR = MAIN_TOUR

type Run = { steps: TourStep[]; index: number; mode: 'tour' | 'single'; onEnd?: () => void }
interface GuideApi {
  startTour: (steps: TourStep[], onEnd?: () => void) => void
  showTopic: (topic: string) => void
  active: boolean
  /** Hết tutorial → mở màn đặt mục tiêu ví tiết kiệm (GoalPromptHost hiển thị). */
  goalRequested: boolean
  requestGoal: (open: boolean) => void
}
const GuideCtx = createContext<GuideApi>({ startTour: () => {}, showTopic: () => {}, active: false, goalRequested: false, requestGoal: () => {} })
export const useGuide = () => useContext(GuideCtx)

/** Tìm phần tử đang hiển thị gắn data-guide (bỏ qua bản ẩn). */
function findTarget(topic: string): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-guide="${topic}"]`))
  return els.find((el) => el.getClientRects().length > 0 && el.offsetParent !== null) ?? els[0] ?? null
}

export function GuideProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [run, setRun] = useState<Run | null>(null)
  const [lastTour, setLastTour] = useState<{ steps: TourStep[]; onEnd?: () => void } | null>(null)
  const [goalRequested, requestGoal] = useState(false)

  const startTour = useCallback((steps: TourStep[], onEnd?: () => void) => {
    setLastTour({ steps, onEnd })
    setRun({ steps, index: 0, mode: 'tour', onEnd })
  }, [])
  const showTopic = useCallback((topic: string) => setRun({ steps: [{ topic }], index: 0, mode: 'single' }), [])
  const api = useMemo(() => ({ startTour, showTopic, active: !!run, goalRequested, requestGoal }), [startTour, showTopic, run, goalRequested])

  // Bước cần màn khác → tự chuyển màn, Spotlight chờ phần tử xuất hiện rồi mới soi.
  const step = run?.steps[run.index]
  useEffect(() => {
    if (step?.path && pathname !== step.path) router.push(step.path)
  }, [step?.path, pathname, router])

  const end = () => {
    const cb = run?.mode === 'tour' ? run.onEnd : undefined
    setRun(null)
    cb?.()
  }

  return (
    <GuideCtx.Provider value={api}>
      {children}
      {run && step && (
        <Spotlight
          key={`${run.mode}-${run.index}-${step.topic}`}
          run={run}
          ready={!step.path || pathname === step.path}
          onPrev={() => setRun({ ...run, index: Math.max(0, run.index - 1) })}
          onNext={() => (run.index + 1 < run.steps.length ? setRun({ ...run, index: run.index + 1 }) : end())}
          onClose={end}
          onReplay={() => {
            const tour = lastTour ?? { steps: MAIN_TOUR }
            setRun({ steps: tour.steps, index: 0, mode: 'tour', onEnd: tour.onEnd })
          }}
        />
      )}
    </GuideCtx.Provider>
  )
}

const PAD = 6
const CARD_W = 340

function Spotlight({ run, ready, onPrev, onNext, onClose, onReplay }: { run: Run; ready: boolean; onPrev: () => void; onNext: () => void; onClose: () => void; onReplay: () => void }) {
  const { lang, t } = useLang()
  const topicId = run.steps[run.index].topic
  const topic = GUIDE_TOPICS[topicId]
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [vw, setVw] = useState(0)
  const [vh, setVh] = useState(0)

  // Chờ phần tử xuất hiện (màn mới vừa chuyển tới), cuộn tới ngay rồi mới hiện — thẻ bật lên tại chỗ, không trượt.
  useLayoutEffect(() => {
    if (!ready) return
    let alive = true
    let tries = 0
    let timer = 0
    const measure = () => {
      setVw(window.innerWidth)
      setVh(window.innerHeight)
      setRect(findTarget(topicId)?.getBoundingClientRect() ?? null)
    }
    const find = () => {
      if (!alive) return
      const el = findTarget(topicId)
      if (!el && tries++ < 30) {
        timer = window.setTimeout(find, 120)
        return
      }
      el?.scrollIntoView({ block: 'center', behavior: 'auto' })
      timer = window.setTimeout(measure, 60)
    }
    find()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      alive = false
      window.clearTimeout(timer)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [topicId, ready])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onNext()
      if (e.key === 'ArrowLeft' && run.index > 0) onPrev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onNext, onPrev, run.index])

  if (typeof document === 'undefined' || !topic) return null
  const tour = run.mode === 'tour'
  const total = run.steps.length
  const shown = vw > 0

  // Thẻ chú thích: dưới phần được soi nếu đủ chỗ, không thì phía trên; luôn nằm trong màn hình.
  const cardW = Math.min(CARD_W, vw - 32)
  // Thẻ chú thích: đặt về phía còn nhiều chỗ hơn; nếu cả hai phía đều chật (phần được soi quá cao)
  // thì ghim ở đáy màn hình, đè lên phần dưới của vùng soi — không bao giờ tràn khỏi màn hình.
  const NEED = 200
  const spaceBelow = rect ? vh - (rect.bottom + PAD + 14) : vh
  const spaceAbove = rect ? rect.top - PAD - 14 : 0
  const fitsBelow = spaceBelow >= NEED
  const fitsAbove = spaceAbove >= NEED
  const below = !rect || fitsBelow || (!fitsAbove && spaceBelow >= spaceAbove)
  const pinned = !!rect && !fitsBelow && !fitsAbove
  const cardTop = rect ? rect.bottom + PAD + 14 : vh / 2 - 95
  const cardBottom = pinned ? 16 : rect && !below ? vh - (rect.top - PAD - 14) : undefined
  const cardLeft = rect ? Math.min(Math.max(16, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 16) : (vw - cardW) / 2
  const arrowLeft = rect ? Math.min(Math.max(cardLeft + 20, rect.left + rect.width / 2 - 8), cardLeft + cardW - 36) : 0

  return createPortal(
    <div className="fixed inset-0 z-[200]" role="dialog" aria-modal="true" aria-label={lang === 'en' ? topic.titleEn : topic.title}>
      {rect ? (
        <div
          className="animate-fade-in pointer-events-none absolute rounded-[22px]"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: '0 0 0 4px rgba(255,255,255,0.92), 0 0 0 9999px rgba(28,26,24,0.66)',
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(28,26,24,0.66)]" />
      )}
      {/* Chặn bấm xuyên xuống app; bấm nền tối = đóng (với (i)) */}
      <button type="button" aria-label={t('Đóng hướng dẫn', 'Close guide')} className="absolute inset-0 cursor-default" onClick={tour ? undefined : onClose} />

      {tour && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-[max(16px,env(safe-area-inset-top))] right-4 rounded-full bg-white/15 px-3.5 py-2 text-[13px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/25"
        >
          {t('Bỏ qua hướng dẫn', 'Skip tutorial')}
        </button>
      )}

      {shown && rect && !pinned && (
        <span
          aria-hidden
          className="absolute h-0 w-0 border-x-8 border-x-transparent"
          style={below ? { top: cardTop - 8, left: arrowLeft, borderBottom: '8px solid #fff' } : { top: rect.top - PAD - 15, left: arrowLeft, borderTop: '8px solid #fff' }}
        />
      )}
      {shown && (
      <div
        className="guide-pop absolute flex flex-col rounded-[22px] bg-white p-[18px] text-ink shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)]"
        style={{
          ...(cardBottom !== undefined ? { bottom: cardBottom } : { top: cardTop }),
          left: cardLeft,
          width: cardW,
          // Bật ra từ phía mũi tên chỉ vào phần được soi.
          transformOrigin: `${Math.round(arrowLeft - cardLeft + 8)}px ${below ? 'top' : 'bottom'}`,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] font-bold text-brand-dark">{tour ? `${t('Bước', 'Step')} ${run.index + 1}/${total}` : t('Hướng dẫn', 'Guide')}</p>
          {!tour && (
            <button type="button" onClick={onClose} aria-label={t('Đóng', 'Close')} className="-mt-1 -mr-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream">
              <X size={16} strokeWidth={2.2} />
            </button>
          )}
        </div>
        <p className="mt-1 text-[16px] font-bold tracking-[-0.01em]">{lang === 'en' ? topic.titleEn : topic.title}</p>
        <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-ink/80">{lang === 'en' ? topic.bodyEn : topic.body}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          {tour ? (
            <span className="flex gap-1" aria-hidden>
 {run.steps.map((k, i) => (
                <span key={`${k.topic}-${i}`} className={cn('h-[7px] rounded-full transition-all', i === run.index ? 'w-[18px] bg-brand' : 'w-[7px] bg-cream-deep')} />
              ))}
            </span>
          ) : (
            <button type="button" onClick={onReplay} className="text-[13px] font-semibold text-ink underline-offset-2 hover:underline">
              {t('Xem lại cả tutorial', 'Replay tutorial')}
            </button>
          )}
          <span className="flex gap-2">
            {tour && run.index > 0 && (
              <button type="button" onClick={onPrev} className="h-9 rounded-full bg-cream-deep px-4 text-[13px] font-semibold">
                {t('Quay lại', 'Back')}
              </button>
            )}
            <button type="button" onClick={tour ? onNext : onClose} className="h-9 rounded-full bg-brand px-5 text-[13px] font-semibold text-white">
              {tour ? (run.index + 1 < total ? t('Tiếp', 'Next') : t('Xong', 'Done')) : t('Đã hiểu', 'Got it')}
            </button>
          </span>
        </div>
      </div>
      )}
    </div>,
    document.body,
  )
}

/** Nút (i) nhỏ, căn giữa theo dòng tiêu đề bên cạnh; bấm để xem lại hướng dẫn phần đó. */
export function InfoDot({ topic, className }: { topic: string; className?: string }) {
  const { showTopic } = useGuide()
  const { t } = useLang()
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        showTopic(topic)
      }}
      aria-label={t('Xem hướng dẫn', 'Show guide')}
      className={cn(
        'inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-cream-deep text-[11px] leading-none font-bold text-ink transition-colors hover:bg-brand hover:text-white',
        className,
      )}
    >
      i
    </button>
  )
}
