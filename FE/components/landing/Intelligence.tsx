'use client'

import { useState } from 'react'
import { Ban, Check, Database, ShieldAlert, Star, Store } from 'lucide-react'
import { cartItems, stores, storeTotal } from '@/data/mock'
import { Button, MoneyText } from '@/components/ui'
import { AuroraBackdrop, BlurText, Magnet, ScrollReveal, SpotlightCard } from '@/components/effects/ReactBits'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

const card = 'rounded-[22px] bg-white/[0.04] p-5 ring-1 ring-white/10 backdrop-blur-sm sm:rounded-[28px] sm:p-7'
const STORE_TOTALS = stores.map((s) => storeTotal(cartItems, s.id))

export function Intelligence() {
  const { lang, t } = useLang()
  const [tab, setTab] = useState<0 | 1 | 2>(0)

  const ragCard = (
    <SpotlightCard spotlightColor="rgba(232, 76, 43, 0.22)" className={card}>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-alert/15 text-[#ff6b6b] sm:h-11 sm:w-11">
        <ShieldAlert size={20} strokeWidth={1.6} />
      </span>
      <h3 className="mt-4 text-[19px] leading-[1.2] font-semibold tracking-[-0.02em] sm:mt-6 sm:text-[22px]">
        {t('Chặn dị ứng cứng bằng RAG + pgvector', 'Hard allergen blocking with RAG + pgvector')}
      </h3>
      <p className="mt-2.5 text-[14px] leading-relaxed text-white/60 sm:mt-3 sm:text-[15px]">
        {t(
          'Mỗi công thức được tách thành nguyên liệu và lưu dưới dạng vector. Bộ lọc cứng loại mọi món chứa chất gây dị ứng trước khi AI được phép gợi ý.',
          'Every recipe is decomposed into normalized ingredients & vectors. Hard rules strip allergens before the LLM ever sees candidates.',
        )}
      </p>
      <ul className="mt-5 space-y-2 text-[13px] sm:mt-6 sm:text-[14px]">
        {[
          { t: t('Gỏi cuốn tôm thịt', 'Shrimp & Pork Spring Rolls'), r: t('Chứa tôm', 'Shrimp'), ok: false },
          { t: t('Gà xào sả ớt', 'Peanut Lemongrass Chicken'), r: t('Đậu phộng', 'Peanuts'), ok: false },
          { t: t('Gà chiên sả nồi chiên', 'Air-Fried Lemongrass Chicken'), r: t('An toàn', 'Safe'), ok: true },
        ].map((x) => (
          <li key={x.t} className="flex items-center gap-2.5 rounded-[14px] bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/[0.06] sm:gap-3 sm:rounded-[16px] sm:px-3.5">
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', x.ok ? 'bg-herb text-white' : 'bg-alert/20 text-[#ff6b6b]')}>
              {x.ok ? <Check size={13} strokeWidth={2.4} /> : <Ban size={13} strokeWidth={2} />}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', !x.ok && 'text-white/45 line-through decoration-white/30')}>{x.t}</span>
            <span className={cn('shrink-0 text-[11.5px] font-medium sm:text-[12px]', x.ok ? 'text-[#4ade80]' : 'text-[#ff6b6b]')}>{x.r}</span>
          </li>
        ))}
      </ul>
    </SpotlightCard>
  )

  const priceCard = (
    <SpotlightCard spotlightColor="rgba(59, 130, 246, 0.22)" className={card}>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-info/20 text-[#7aa2ff] sm:h-11 sm:w-11">
        <Store size={20} strokeWidth={1.6} />
      </span>
      <h3 className="mt-4 text-[19px] leading-[1.2] font-semibold tracking-[-0.02em] sm:mt-6 sm:text-[22px]">
        {t('3.621 giá SKU thật từ Co.op Online & GO!', '3,621 real SKU prices from Co.op Online & GO!')}
      </h3>
      <p className="mt-2.5 text-[14px] leading-relaxed text-white/60 sm:mt-3 sm:text-[15px]">
        {t(
          'Nguyên liệu được ánh xạ tới mã hàng cụ thể ở từng chuỗi, cập nhật mỗi sáng — cùng một giỏ, bạn thấy ngay nơi rẻ nhất.',
          'Ingredients map to live supermarket SKUs updated daily — see the cheapest chain for your exact weekly cart at a glance.',
        )}
      </p>
      <div className="mt-5 space-y-3 sm:mt-6">
        {stores.map((s, i) => (
          <div key={s.id}>
            <div className="flex justify-between text-[13px]">
              <span className={i === 0 ? 'text-white' : 'text-white/55'}>{s.name}</span>
              <MoneyText value={STORE_TOTALS[i]} className={i === 0 ? 'font-semibold text-[#4ade80]' : 'text-white/55'} />
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className={cn('h-full rounded-full', i === 0 ? 'bg-[#4ade80]' : 'bg-white/20')} style={{ width: `${(STORE_TOTALS[i] / 560000) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </SpotlightCard>
  )

  const tasteCard = (
    <SpotlightCard spotlightColor="rgba(245, 177, 0, 0.20)" className={card}>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold sm:h-11 sm:w-11">
        <Star size={20} strokeWidth={1.6} />
      </span>
      <h3 className="mt-4 text-[19px] leading-[1.2] font-semibold tracking-[-0.02em] sm:mt-6 sm:text-[22px]">
        {t('Học khẩu vị qua từng ngôi sao', 'Learns your taste with every star')}
      </h3>
      <p className="mt-2.5 text-[14px] leading-relaxed text-white/60 sm:mt-3 sm:text-[15px]">
        {t(
          'Mỗi lượt chấm sao cập nhật hồ sơ khẩu vị của gia đình. Tuần sau, thực đơn nghiêng về những món cả nhà thật sự thích.',
          'Every star rating & feedback updates your family taste profile so next week’s menu fits even better.',
        )}
      </p>
      <div className="mt-5 space-y-3 sm:mt-6">
        {[
          { t: t('Cơm nhà', 'Home-style'), v: 82 },
          { t: t('Nồi chiên', 'Air fryer'), v: 64 },
          { t: t('Giàu đạm', 'High protein'), v: 58 },
        ].map((x) => (
          <div key={x.t}>
            <div className="flex justify-between text-[13px] text-white/70">
              <span>{x.t}</span>
              <span className="tabular">{x.v}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full rounded-full bg-gradient-to-r from-terra to-gold" style={{ width: `${x.v}%` }} />
            </div>
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white/[0.04] px-3 py-2 text-[12.5px] sm:text-[13px]">
          <span className="text-white/55">{t('Đồ cay', 'Spicy food')}</span>
          <span className="text-right text-[#fbbf24]">{t('Đã loại khỏi gợi ý', 'Excluded from picks')}</span>
        </div>
      </div>
    </SpotlightCard>
  )

  const cards = [ragCard, priceCard, tasteCard]
  const tabs: Array<{ id: 0 | 1 | 2; label: string; icon: typeof ShieldAlert }> = [
    { id: 0, label: t('Lọc dị ứng', 'Allergens'), icon: ShieldAlert },
    { id: 1, label: t('4 Siêu thị', '4 Chains'), icon: Store },
    { id: 2, label: t('Khẩu vị AI', 'Taste AI'), icon: Star },
  ]

  return (
    <section id="savory-ai" className="scroll-mt-24 px-3 py-6 sm:px-5 sm:py-8">
      <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[28px] bg-slate-deep px-4 py-12 text-white sm:rounded-[40px] sm:px-10 sm:py-20 lg:px-16 lg:py-28">
        <AuroraBackdrop />
        <div className="relative mx-auto max-w-[1120px]">
          <ScrollReveal>
            <div className="max-w-[720px]">
              <p className="text-[13px] font-medium tracking-wide text-[#ff8a6b] uppercase sm:text-[14px]">Savory AI</p>
              <h2 className="mt-2.5 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] sm:mt-3 sm:text-[52px]">
                <BlurText key={lang} text={t('Thông minh ở từng nguyên liệu.', 'Intelligence down to every ingredient.')} delay={55} />
              </h2>
              <p className="mt-3.5 text-[14.5px] leading-[1.55] text-white/60 sm:mt-5 sm:text-[18px]">
                {t(
                  'Ba lớp công nghệ chạy phía sau mỗi thực đơn — để bữa ăn an toàn, giá đúng và ngày càng hợp khẩu vị.',
                  'Three layers of intelligence behind every plan — safe for allergies, grounded in real prices, and smarter every week.',
                )}
              </p>
            </div>
          </ScrollReveal>

          {/* Dedicated Mobile Interactive Tab Switcher (fits in 1 clean viewport) */}
          <div className="mt-7 md:hidden">
            <div className="grid grid-cols-3 gap-1.5 rounded-[16px] bg-white/[0.06] p-1 ring-1 ring-white/10">
              {tabs.map((tb) => {
                const active = tab === tb.id
                const Icon = tb.icon
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTab(tb.id)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-[12px] px-2 py-2.5 text-[12px] font-semibold transition-all',
                      active ? 'bg-white text-ink shadow-sm' : 'text-white/65',
                    )}
                  >
                    <Icon size={13} strokeWidth={2} />
                    <span className="truncate">{tb.label}</span>
                  </button>
                )
              })}
            </div>
            <div key={tab} className="animate-fade-in mt-3.5">
              {cards[tab]}
            </div>
          </div>

          {/* Desktop 3-Column Bento Grid */}
          <ScrollReveal delay={130}>
            <div className="mt-14 hidden gap-5 md:grid lg:grid-cols-3">
              {ragCard}
              {priceCard}
              {tasteCard}
            </div>
          </ScrollReveal>

          <ScrollReveal delay={200}>
            <div className="mt-8 flex flex-col items-stretch gap-3.5 sm:mt-12 sm:flex-row sm:items-center sm:gap-4">
              <Magnet padding={44} magnetStrength={4.5} className="w-full sm:w-auto">
                <Button to="/workspace/demo" block size="lg" variant="primary" className="sm:w-auto">
                  {t('Xem Savory AI hoạt động', 'See Savory AI in action')}
                </Button>
              </Magnet>
              <span className="inline-flex items-center justify-center gap-2 text-[13px] text-white/50 sm:justify-start sm:text-[14px]">
                <Database size={15} strokeWidth={1.6} /> {t('364 món đã chuẩn hoá nguyên liệu', '364 recipes with normalized ingredients')}
              </span>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
