'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Check, ClipboardList, PiggyBank, ShoppingBasket, Sparkles, type LucideIcon } from 'lucide-react'
import { cartItems, images, stores, storeTotal } from '@/data/mock'
import { IconBadge, MoneyText, ProgressRing } from '@/components/ui'
import { BlurText, ScrollReveal } from '@/components/effects/ReactBits'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

interface Step {
  n: string
  title: string
  desc: string
  icon: LucideIcon
  img: string
  panel: (t: (vi: string, en: string) => string) => ReactNode
}

const STORE_TOTALS = stores.map((s) => storeTotal(cartItems, s.id))

const STEPS: Step[] = [
  {
    n: '01',
    title: 'Khai báo',
    desc: 'Số người, mục tiêu, dị ứng, dụng cụ bếp và ngân sách — mất chưa đến 1 phút.',
    icon: ClipboardList,
    img: images.comnha,
    panel: (t) => (
      <>
        <p className="text-[13px] text-muted">{t('Hồ sơ gia đình', 'Family profile')}</p>
        <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{t('2 người · Duy trì', '2 people · Maintain')}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[t('Chặn: Tôm', 'Blocked: Shrimp'), t('Chặn: Đậu phộng', 'Blocked: Peanuts')].map((tag) => (
            <span key={tag} className="rounded-full bg-alert px-2.5 py-1 text-[12px] font-medium text-white">
              {tag}
            </span>
          ))}
          <span className="rounded-full bg-amber-wash px-2.5 py-1 text-[12px] font-medium text-amber">{t('Không cay', 'Non-spicy')}</span>
          <span className="rounded-full bg-ink/[0.05] px-2.5 py-1 text-[12px] font-medium">{t('Nồi chiên', 'Air fryer')}</span>
        </div>
      </>
    ),
  },
  {
    n: '02',
    title: 'Savory AI',
    desc: 'AI ghép 14 bữa cân bằng dinh dưỡng, chỉ từ những món đã qua bộ lọc dị ứng.',
    icon: Sparkles,
    img: images.pho,
    panel: (t) => (
      <>
        <p className="text-[13px] text-muted">{t('Hoàn tất trong 8 giây', 'Generated in 8 seconds')}</p>
        <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{t('14 bữa an toàn', '14 safe meals')}</p>
        <ul className="mt-3 space-y-1.5 text-[14px]">
          {[
            t('Gà chiên sả nồi chiên', 'Air-Fried Lemongrass Chicken'),
            t('Canh chua cá lóc', 'Sweet & Sour Fish Soup'),
            t('Phở bò tái nhà làm', 'Homemade Rare Beef Pho'),
          ].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-herb text-white">
                <Check size={11} strokeWidth={2.6} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    n: '03',
    title: 'Siêu thị',
    desc: 'Giỏ hàng tự gom nguyên liệu và so giá thật ở Co.op Online & GO!, thanh toán qua VietQR.',
    icon: ShoppingBasket,
    img: images.groceries,
    panel: (t) => (
      <>
        <p className="text-[13px] text-muted">{t('So giá cùng một giỏ', 'Same cart at Co.op Online & GO!')}</p>
        <div className="mt-3 space-y-2">
          {stores.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 text-[13px]">
              <span className="w-[92px] shrink-0 truncate">{s.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                <span className={cn('block h-full rounded-full', i === 0 ? 'bg-herb' : 'bg-ink/25')} style={{ width: `${(STORE_TOTALS[i] / 560000) * 100}%` }} />
              </span>
              <MoneyText value={STORE_TOTALS[i]} className={cn('w-[72px] text-right', i === 0 ? 'font-semibold text-herb' : 'text-muted')} />
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    n: '04',
    title: 'Tiết kiệm',
    desc: 'Phần dư so với ngân sách được ghi vào sổ tiết kiệm — Savory không giữ tiền của bạn.',
    icon: PiggyBank,
    img: images.trung,
    panel: (t) => (
      <div className="flex items-center gap-4">
        <ProgressRing value={0.68} size={76} stroke={8}>
          <span className="tabular text-[15px] font-semibold">68%</span>
        </ProgressRing>
        <div>
          <p className="text-[13px] text-muted">{t('Tuần này dư', 'Weekly surplus')}</p>
          <MoneyText value={113500} sign className="text-[24px] font-semibold tracking-[-0.02em] text-herb" />
          <p className="text-[12px] text-muted">
            {t('Quỹ Đà Lạt', 'Da Lat Trip Fund')} · <MoneyText value={1364000} />
          </p>
        </div>
      </div>
    ),
  },
]

const ROTATE_MS = 6000

const STEP_EN: Array<{ title: string; desc: string }> = [
  { title: 'Profile', desc: 'Household size, goals, allergies, kitchen appliances, and weekly budget — under 1 minute.' },
  { title: 'Savory AI', desc: 'AI assembles 14 balanced meals strictly from recipes cleared by the hard allergen filter.' },
  { title: 'Supermarkets', desc: 'Auto-aggregated grocery cart comparing real Co.op Online & GO! prices, paid via VietQR.' },
  { title: 'Savings', desc: 'Every VND left under budget is logged into your personal non-custodial savings ledger.' },
]

const STEP_SHORT_EN = ['Profile', 'Savory AI', 'Groceries', 'Savings']

export function Journey() {
  const { lang, t } = useLang()
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)

  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), ROTATE_MS)
    return () => clearTimeout(t)
  }, [active, auto])

  const s = STEPS[active]
  return (
    <section id="cach-hoat-dong" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <ScrollReveal>
          <p className="text-[13px] font-medium tracking-wide text-terra uppercase sm:text-[14px]">{t('Cách hoạt động', 'How It Works')}</p>
          <h2 className="mt-2.5 max-w-[680px] text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] sm:mt-3 sm:text-[48px]">
            <BlurText key={lang} text={t('Từ căn bếp đến sổ tiết kiệm', 'From your kitchen to your savings ledger')} delay={55} />
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={120}>
          {/* Dedicated Mobile Story Layout: segmented 4-step pills + unified photo & live panel card */}
          <div className="mt-6 md:hidden">
            <div className="grid grid-cols-4 gap-1.5 rounded-[18px] bg-white p-1.5 shadow-card">
              {STEPS.map((st, i) => {
                const on = i === active
                const title = lang === 'en' ? STEP_SHORT_EN[i] : st.title
                return (
                  <button
                    key={st.n}
                    type="button"
                    onClick={() => {
                      setActive(i)
                      setAuto(false)
                    }}
                    aria-current={on}
                    className={cn(
                      'flex flex-col items-center rounded-[13px] px-1 py-2 text-center transition-all',
                      on ? 'bg-ink text-white shadow-sm' : 'text-muted',
                    )}
                  >
                    <span className={cn('tabular text-[10px] font-semibold', on ? 'text-terra-soft' : 'text-muted/70')}>{st.n}</span>
                    <span className="mt-0.5 w-full truncate text-[11.5px] font-semibold">{title}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-3.5 overflow-hidden rounded-[26px] bg-white shadow-card ring-1 ring-ink/[0.04]">
              <div className="relative h-[196px] overflow-hidden">
                {STEPS.map((st, i) => (
                  <img
                    key={st.n}
                    src={st.img}
                    alt=""
                    aria-hidden
                    className={cn('absolute inset-0 h-full w-full object-cover transition-all duration-[700ms]', i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0')}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-[0.05em] text-ink backdrop-blur">
                  {t('BƯỚC', 'STEP')} {s.n}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">{lang === 'en' ? STEP_EN[active].title : s.title}</p>
                  <p className="mt-1 text-[13px] leading-snug text-white/85">{lang === 'en' ? STEP_EN[active].desc : s.desc}</p>
                </div>
                {auto && (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <span key={active} className="block h-full origin-left bg-terra" style={{ animation: `journey-fill ${ROTATE_MS}ms linear both` }} />
                  </span>
                )}
              </div>
              <div key={active} className="animate-fade-in p-4">
                {s.panel(t)}
              </div>
            </div>
          </div>

          {/* Desktop 2-Column Interactive Layout */}
          <div className="mt-12 hidden gap-8 md:grid lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
            <ol className="space-y-2">
              {STEPS.map((st, i) => {
                const on = i === active
                const title = lang === 'en' ? STEP_EN[i].title : st.title
                const desc = lang === 'en' ? STEP_EN[i].desc : st.desc
                return (
                  <li key={st.n}>
                    <button
                      type="button"
                      onClick={() => {
                        setActive(i)
                        setAuto(false)
                      }}
                      aria-current={on}
                      className={cn('w-full rounded-[24px] p-5 text-left transition-all duration-300', on ? 'bg-white shadow-card' : 'hover:bg-white/50')}
                    >
                      <div className="flex items-start gap-4">
                        <IconBadge icon={st.icon} tone={on ? 'terra' : 'neutral'} size={40} />
                        <div className="flex-1">
                          <p className="flex items-baseline gap-2">
                            <span className={cn('tabular text-[14px]', on ? 'text-terra' : 'text-muted')}>{st.n}</span>
                            <span className="text-[20px] font-semibold tracking-[-0.02em]">{title}</span>
                          </p>
                          <p className={cn('grid transition-all duration-500', on ? 'mt-1.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                            <span className="overflow-hidden text-[15px] leading-relaxed text-muted">{desc}</span>
                          </p>
                        </div>
                      </div>
                      {on && auto && (
                        <span className="mt-4 ml-[60px] block h-0.5 overflow-hidden rounded-full bg-ink/[0.06]">
                          <span key={active} className="block h-full origin-left rounded-full bg-terra" style={{ animation: `journey-fill ${ROTATE_MS}ms linear both` }} />
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="relative min-h-[440px] overflow-hidden rounded-[32px] shadow-[0_30px_60px_-30px_rgba(25,26,24,0.45)] lg:min-h-[520px]">
              {STEPS.map((st, i) => (
                <img
                  key={st.n}
                  src={st.img}
                  alt=""
                  aria-hidden
                  className={cn('absolute inset-0 h-full w-full object-cover transition-all duration-[900ms]', i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0')}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <span className="absolute top-5 left-5 rounded-full bg-white/85 px-3 py-1.5 text-[12px] font-semibold tracking-[0.06em] backdrop-blur">
                {t('BƯỚC', 'STEP')} {s.n}
              </span>
              <div key={active} className="animate-fade-up absolute bottom-5 left-5 w-[340px] rounded-[24px] bg-white p-5 shadow-float">
                {s.panel(t)}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
      <style>{`@keyframes journey-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  )
}
