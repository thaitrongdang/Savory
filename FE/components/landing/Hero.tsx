'use client'

import { ArrowRight, Clock, PiggyBank, Play, ShieldCheck, Sparkles } from 'lucide-react'
import { images } from '@/data/mock'
import { Button, IconBadge, MoneyText } from '@/components/ui'
import { BlurText, CountUp, Magnet, TiltedCard } from '@/components/effects/ReactBits'
import Grainient from '@/components/effects/Grainient'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

const CARDS = [
  { img: images.ga, pill: 'NỒI CHIÊN', pillEn: 'AIR FRYER', title: 'Gà chiên sả', titleEn: 'Lemongrass Chicken', time: 25, price: 38000, pillCls: 'bg-ink text-white' },
  { img: images.comnha, pill: 'CƠM NHÀ', pillEn: 'HOME-STYLE', title: 'Thịt kho trứng & canh rau', titleEn: 'Braised Pork & Soup', time: 45, price: 41000, pillCls: 'bg-white text-ink' },
  { img: images.canhchua, pill: '0% DỊ ỨNG', pillEn: '0% ALLERGEN', title: 'Canh chua cá lóc', titleEn: 'Sweet & Sour Fish Soup', time: 30, price: 35000, pillCls: 'bg-herb text-white', icon: true },
  { img: images.dauphu, pill: '20 PHÚT', pillEn: '20 MIN', title: 'Đậu phụ sốt cà chua', titleEn: 'Tomato Braised Tofu', time: 20, price: 29000, pillCls: 'bg-terra text-white' },
]

function FoodCard({ c, className }: { c: (typeof CARDS)[number]; className?: string }) {
  const { lang, t } = useLang()
  return (
    <TiltedCard maxTilt={6} className={className}>
      <figure className="group relative aspect-[4/5] overflow-hidden rounded-[28px] shadow-[0_24px_48px_-24px_rgba(25,26,24,0.4)]">
        <img src={c.img} alt={lang === 'en' ? c.titleEn : c.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-[1.06]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
        <span className={cn('absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.05em] sm:top-4 sm:left-4 sm:px-3 sm:py-1.5 sm:text-[11px]', c.pillCls)}>
          {c.icon && <ShieldCheck size={11} strokeWidth={2.2} />}
          {lang === 'en' ? c.pillEn : c.pill}
        </span>
        <figcaption className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-5">
          <p className="text-[14px] leading-[1.2] font-semibold tracking-[-0.02em] sm:text-[18px]">{lang === 'en' ? c.titleEn : c.title}</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-white/85 sm:mt-2 sm:gap-2 sm:text-[13px]">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} strokeWidth={1.8} />
              {c.time} {t('phút', 'min')}
            </span>
            <span className="h-1 w-1 rounded-full bg-white/50" />
            <MoneyText value={c.price} />
          </div>
        </figcaption>
      </figure>
    </TiltedCard>
  )
}

export function Hero() {
  const { lang, t } = useLang()
  return (
    <section className="relative overflow-hidden pt-24 pb-14 sm:pt-32 sm:pb-20 lg:pt-40 lg:pb-28">
      {/* Savory-tuned React Bits Grainient WebGL background — anchored cleanly to top-left */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Grainient
          colors={['#FAF6F0', '#FAF6F0', '#FBE6D8', '#F5B596', '#E8613E']}
          type="linear"
          angle={322}
          flow={1.15}
          scale={1.05}
          speed={0.65}
          silk={0.45}
          grainAmount={0.065}
          grainSize={1.2}
          interactive
          stir={0.9}
          clickSwirl
          intro
        />
        {/* Keep right food-card grid & bottom seam resting on calm Warm Kitchen Cream */}
        <div className="absolute inset-0 bg-[radial-gradient(65%_70%_at_78%_62%,rgba(250,246,240,0.72)_0%,rgba(250,246,240,0)_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-b from-transparent to-cream" />
      </div>
      <div className="relative z-10 mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 sm:gap-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="min-w-0 animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-muted shadow-card sm:px-3.5 sm:text-[13px]">
            <Sparkles size={14} strokeWidth={1.8} className="text-terra" />
            {t('Trợ lý bữa ăn AI cho gia đình Việt', 'AI Meal & Budget Assistant for Families')}
          </span>
          <h1 key={lang} className="mt-5 text-[36px] leading-[1.12] font-semibold tracking-[-0.03em] sm:mt-6 sm:text-[58px] xl:text-[68px]">
            <BlurText text={t('Ăn ngon mỗi ngày.', 'Eat well every day.')} delay={70} />
            <br />
            <BlurText text={t('Đi chợ đúng giá.', 'Shop at true prices.')} delay={85} />
            <br />
            <BlurText text={t('Dư tiền tiết kiệm.', 'Save the surplus.')} delay={95} className="text-terra" />
          </h1>
          <p className="mt-4 max-w-[520px] text-[15.5px] leading-[1.55] font-normal text-ink/85 sm:mt-6 sm:text-[18px] lg:text-[20px]">
            {t(
              'Savory lên thực đơn 7 ngày hợp khẩu vị cả nhà, chặn tuyệt đối món gây dị ứng, so giá thật tại Co.op Online & GO! và ghi phần tiền dư vào sổ tiết kiệm của bạn.',
              'Savory plans 7 days of tailored meals, hard-blocks allergens, compares real Co.op Online & GO! prices, and logs your weekly surplus into savings.',
            )}
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:gap-3">
            <Magnet padding={48} magnetStrength={4.5} className="w-full sm:w-auto">
              <Button to="/workspace" block size="lg" variant="primary" trailing={<ArrowRight size={17} strokeWidth={1.8} />} className="sm:w-auto">
                {t('Bắt đầu xài app', 'Launch App')}
              </Button>
            </Magnet>
            <Button to="/workspace/demo" block size="lg" variant="secondary" icon={<Play size={16} strokeWidth={2} className="fill-ink" />} className="sm:w-auto">
              {t('Xem Demo tự chạy (8 bước)', 'Watch Auto Demo (8 steps)')}
            </Button>
          </div>
          <dl className="mt-7 grid max-w-[540px] grid-cols-3 divide-x divide-ink/12 rounded-[20px] bg-white/75 p-3.5 shadow-card backdrop-blur-md md:mt-12 md:rounded-none md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
            <div className="pr-2.5 text-center md:pr-3 md:text-left">
              <dt className="sr-only">{t('Món Việt chuẩn hoá', 'Normalized dishes')}</dt>
              <dd className="tabular text-[20px] leading-none font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">
                <CountUp to={200} suffix="+" duration={1400} />
              </dd>
              <dd className="mt-1.5 text-[11px] leading-snug font-medium text-ink/75 sm:mt-2 sm:text-[14px]">
                {t('Món Việt chuẩn hoá', 'Normalized recipes')}
              </dd>
            </div>
            <div className="px-2 text-center md:pl-5 md:pr-3 md:text-left">
              <dt className="sr-only">{t('Lọt món dị ứng', 'Allergen leakage')}</dt>
              <dd className="tabular text-[20px] leading-none font-semibold tracking-[-0.03em] text-herb sm:text-[30px]">0%</dd>
              <dd className="mt-1.5 text-[11px] leading-snug font-medium text-ink/75 sm:mt-2 sm:text-[14px]">
                {t('Lọt món dị ứng', 'Allergen leakage')}
              </dd>
            </div>
            <div className="pl-2 text-center md:pl-5 md:pr-3 md:text-left">
              <dt className="sr-only">{t('So giá siêu thị thật', 'Supermarket chains')}</dt>
              <dd className="tabular text-[20px] leading-none font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">
                <CountUp to={4} suffix={t(' chuỗi', ' chains')} duration={900} />
              </dd>
              <dd className="mt-1.5 text-[11px] leading-snug font-medium text-ink/75 sm:mt-2 sm:text-[14px]">
                {t('So giá siêu thị thật', 'Live grocery pricing')}
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative hidden md:block">
          <div className="grid grid-cols-2 gap-5">
            <div className="space-y-5">
              <FoodCard c={CARDS[0]} />
              <FoodCard c={CARDS[2]} />
            </div>
            <div className="space-y-5 pt-16">
              <FoodCard c={CARDS[1]} />
              <FoodCard c={CARDS[3]} />
            </div>
          </div>
          <div className="animate-fade-up absolute bottom-[38%] -left-10 w-[260px] rounded-[24px] bg-white/95 p-4 shadow-float backdrop-blur-md [animation-delay:300ms]">
            <div className="flex items-center gap-3">
              <IconBadge icon={PiggyBank} tone="herb" size={44} />
              <div>
                <p className="text-[13px] text-muted">{t('Tiết kiệm ngay', 'Saved this week')}</p>
                <p className="text-[18px] leading-tight font-semibold tracking-[-0.02em]">
                  <CountUp to={113500} prefix="+" suffix="đ" duration={1500} className="text-herb" />{' '}
                  <span className="text-[14px] font-normal text-muted">{t('tuần này', 'surplus')}</span>
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
              <div className="h-full w-[81%] rounded-full bg-herb" />
            </div>
            <p className="mt-2 text-[12px] text-muted">
              {t('Đi chợ', 'Groceries')} <MoneyText value={486500} className="font-medium text-ink" /> / {t('ngân sách', 'budget')}{' '}
              <MoneyText value={600000} />
            </p>
          </div>
        </div>

        {/* Dedicated Mobile Visual Showcase: horizontal snap-scroll food deck + clean standalone savings strip */}
        <div className="min-w-0 space-y-4 md:hidden">
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CARDS.map((c) => (
              <figure
                key={c.title}
                className="relative aspect-[4/5] w-[66vw] max-w-[248px] shrink-0 snap-start overflow-hidden rounded-[24px] shadow-[0_18px_36px_-18px_rgba(25,26,24,0.38)]"
              >
                <img src={c.img} alt={lang === 'en' ? c.titleEn : c.title} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/10 to-transparent" />
                <span className={cn('absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.05em]', c.pillCls)}>
                  {c.icon && <ShieldCheck size={11} strokeWidth={2.2} />}
                  {lang === 'en' ? c.pillEn : c.pill}
                </span>
                <figcaption className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                  <p className="text-[15px] leading-[1.2] font-semibold tracking-[-0.02em]">{lang === 'en' ? c.titleEn : c.title}</p>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-white/85">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} strokeWidth={1.8} />
                      {c.time} {t('phút', 'min')}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-white/50" />
                    <MoneyText value={c.price} />
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="rounded-[22px] bg-white/95 p-4 shadow-card ring-1 ring-ink/[0.04]">
            <div className="flex items-center gap-3">
              <IconBadge icon={PiggyBank} tone="herb" size={42} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-muted">{t('Tiết kiệm tuần này', 'Saved this week')}</p>
                  <p className="tabular text-[17px] leading-tight font-semibold tracking-[-0.02em] text-herb">+113.500đ</p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                  <div className="h-full w-[81%] rounded-full bg-herb" />
                </div>
                <p className="mt-1.5 text-[11.5px] text-muted">
                  {t('Đi chợ', 'Groceries')} <MoneyText value={486500} className="font-medium text-ink" /> / {t('ngân sách', 'budget')}{' '}
                  <MoneyText value={600000} />
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
