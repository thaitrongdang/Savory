'use client'

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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
  'plan-cost': {
    title: 'Chi phí đi chợ dự kiến',
    titleEn: 'Estimated grocery cost',
    body: 'Tổng tiền mua đủ nguyên liệu cả tuần ở siêu thị rẻ hơn. Phần còn lại so với ngân sách được ghi vào ví tiết kiệm.',
    bodyEn: 'What the whole week’s ingredients cost at the cheaper store. Whatever is left of your budget goes to your savings wallet.',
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
  'wallet-savings': {
    title: 'Sổ tiết kiệm',
    titleEn: 'Savings ledger',
    body: 'Phần dư sau mỗi tuần đi chợ được ghi vào đây cho tới khi đủ mục tiêu. Sổ chỉ ghi chép, tiền vẫn nằm trong tài khoản ngân hàng của bạn.',
    bodyEn: 'Each week’s leftover budget is logged here until you reach your goal. It’s a ledger only; the money stays in your own bank account.',
  },
}

/** Thứ tự tutorial trên màn Thực đơn. */
export const PLAN_TOUR = ['plan-cost', 'create-cart', 'change-plan', 'plan-days', 'swap', 'tabbar']

type Run = { topics: string[]; index: number; mode: 'tour' | 'single'; onEnd?: () => void }
interface GuideApi {
  startTour: (topics: string[], onEnd?: () => void) => void
  showTopic: (topic: string) => void
  active: boolean
}
const GuideCtx = createContext<GuideApi>({ startTour: () => {}, showTopic: () => {}, active: false })
export const useGuide = () => useContext(GuideCtx)

/** Tìm phần tử đang hiển thị gắn data-guide (bỏ qua bản ẩn). */
function findTarget(topic: string): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-guide="${topic}"]`))
  return els.find((el) => el.getClientRects().length > 0 && el.offsetParent !== null) ?? els[0] ?? null
}

export function GuideProvider({ children, tourTopics = PLAN_TOUR }: { children: ReactNode; tourTopics?: string[] }) {
  const [run, setRun] = useState<Run | null>(null)
  const [lastTour, setLastTour] = useState<{ topics: string[]; onEnd?: () => void } | null>(null)

  const startTour = useCallback((topics: string[], onEnd?: () => void) => {
    setLastTour({ topics, onEnd })
    setRun({ topics, index: 0, mode: 'tour', onEnd })
  }, [])
  const showTopic = useCallback((topic: string) => setRun({ topics: [topic], index: 0, mode: 'single' }), [])
  const api = useMemo(() => ({ startTour, showTopic, active: !!run }), [startTour, showTopic, run])

  const end = () => {
    const cb = run?.mode === 'tour' ? run.onEnd : undefined
    setRun(null)
    cb?.()
  }

  return (
    <GuideCtx.Provider value={api}>
      {children}
      {run && (
        <Spotlight
          key={`${run.mode}-${run.index}-${run.topics[run.index]}`}
          run={run}
          onPrev={() => setRun({ ...run, index: Math.max(0, run.index - 1) })}
          onNext={() => (run.index + 1 < run.topics.length ? setRun({ ...run, index: run.index + 1 }) : end())}
          onClose={end}
          onReplay={() => {
            const tour = lastTour ?? { topics: tourTopics }
            setRun({ topics: tour.topics, index: 0, mode: 'tour', onEnd: tour.onEnd })
          }}
        />
      )}
    </GuideCtx.Provider>
  )
}

const PAD = 6
const CARD_W = 340

function Spotlight({ run, onPrev, onNext, onClose, onReplay }: { run: Run; onPrev: () => void; onNext: () => void; onClose: () => void; onReplay: () => void }) {
  const { lang, t } = useLang()
  const topicId = run.topics[run.index]
  const topic = GUIDE_TOPICS[topicId]
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [vw, setVw] = useState(0)
  const [vh, setVh] = useState(0)

  useLayoutEffect(() => {
    const el = findTarget(topicId)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const measure = () => {
      setVw(window.innerWidth)
      setVh(window.innerHeight)
      setRect(findTarget(topicId)?.getBoundingClientRect() ?? null)
    }
    measure()
    const id = window.setTimeout(measure, 380)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [topicId])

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
  const total = run.topics.length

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
          className="pointer-events-none absolute rounded-[22px] transition-all duration-300 ease-out"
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

      {rect && !pinned && (
        <span
          aria-hidden
          className="absolute h-0 w-0 border-x-8 border-x-transparent"
          style={below ? { top: cardTop - 8, left: arrowLeft, borderBottom: '8px solid #fff' } : { top: rect.top - PAD - 15, left: arrowLeft, borderTop: '8px solid #fff' }}
        />
      )}
      <div
        className="animate-fade-up absolute flex flex-col rounded-[22px] bg-white p-[18px] text-ink shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)]"
        style={{ ...(cardBottom !== undefined ? { bottom: cardBottom } : { top: cardTop }), left: cardLeft, width: cardW, animationDuration: '260ms' }}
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
              {run.topics.map((k, i) => (
                <span key={k} className={cn('h-[7px] rounded-full transition-all', i === run.index ? 'w-[18px] bg-brand' : 'w-[7px] bg-cream-deep')} />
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
