'use client'

import { ArrowRight, Play } from 'lucide-react'
import { Button } from '@/components/ui'
import { BlurText, Magnet } from '@/components/effects/ReactBits'
import GhostFibers from '@/components/effects/GhostFibers'
import { useLang } from '@/state/LanguageContext'

export function Hero() {
  const { lang, t } = useLang()

  return (
    <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-transparent pt-36 pb-24 sm:pt-44 sm:pb-32">
      {/* GhostFibers canvas with lush Velo-style 3D bokeh dot ribbons & true alpha bottom fade */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          maskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 100%)',
        }}
      >
        <div className="absolute inset-0 opacity-100">
          <GhostFibers
            glowColor="#E84C2B"
            secondaryColor="#D97706"
            lineColor="#9A3412"
            gradient="depth"
            layers={4}
            twist={1.35}
            threads={85}
            density={1.15}
            particles={0.55}
            fiberStyle="dots"
            depthOfField={0.9}
            hoverEffect="focus"
            speed={0.55}
            flow={0.45}
            brightness={1.2}
            vignette={0.08}
            grain={0.02}
            dpr={1.5}
            lightMode
            intro={false}
            mouseInteraction
          />
        </div>
      </div>

      {/* Velo-style spacious centered editorial Hero */}
      <div className="relative z-10 mx-auto flex w-full max-w-[820px] flex-col items-center px-5 text-center sm:px-8">
        <h1
          key={lang}
          className="text-[40px] leading-[1.08] font-semibold tracking-[-0.035em] text-ink sm:text-[58px] lg:text-[66px]"
        >
          <BlurText text="Save and " delay={65} />
          <BlurText text="Savory." delay={95} className="text-terra" />
        </h1>

        <p className="animate-fade-up mt-4 max-w-[540px] text-[15px] leading-[1.6] font-normal text-ink/75 sm:mt-5 sm:text-[17.5px] lg:text-[18.5px]">
          {t(
            'Savory lên thực đơn 7 ngày hợp khẩu vị cả nhà, chặn tuyệt đối món gây dị ứng, so giá thật tại Co.op Online & GO! và ghi phần tiền dư vào sổ tiết kiệm của bạn.',
            'Savory plans 7 days of tailored meals, hard-blocks allergens, compares real Co.op Online & GO! prices, and logs your weekly surplus into savings.',
          )}
        </p>

        <div className="animate-fade-up mt-7 flex w-full max-w-[420px] flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-3.5">
          <Magnet padding={48} magnetStrength={4.5} className="w-full sm:w-auto">
            <Button
              to="/workspace"
              block
              size="lg"
              variant="primary"
              trailing={<ArrowRight size={17} strokeWidth={1.8} />}
              className="sm:w-auto"
            >
              {t('Bắt đầu xài app', 'Launch App')}
            </Button>
          </Magnet>
          <Button
            to="/workspace/demo"
            block
            size="lg"
            variant="secondary"
            icon={<Play size={16} strokeWidth={2} className="fill-ink" />}
            className="bg-white/92 backdrop-blur-md sm:w-auto"
          >
            {t('Xem Demo tự chạy (8 bước)', 'Watch Auto Demo (8 steps)')}
          </Button>
        </div>

        <p className="animate-fade-up mt-6 inline-flex items-center gap-2 text-[12px] font-medium text-ink/55 sm:text-[12.5px]">
          <span className="h-1.5 w-1.5 rounded-full bg-herb" />
          <span>{t('Trợ lý bữa ăn AI · MoMo Tech Contest 2026', 'AI Meal & Budget Assistant · MoMo Tech Contest 2026')}</span>
        </p>
      </div>
    </section>
  )
}
