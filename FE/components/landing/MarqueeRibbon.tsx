'use client'

const WORDS = ['Saving', 'Meal-prep', 'Cooking', 'Chef', 'Healthy', 'Safety', 'Tasty']

export function MarqueeRibbon() {
  // Repeat enough times for seamless 50% translate loop on ultra-wide screens
  const track = [...WORDS, ...WORDS, ...WORDS]

  return (
    <div
      aria-label="Savory highlights"
      className="relative overflow-hidden border-y border-ink/[0.06] bg-white/65 py-5 backdrop-blur-sm"
      style={{
        maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
      }}
    >
      <div className="savory-marquee flex w-max items-center hover:[animation-play-state:paused]">
        {[0, 1].map((dup) => (
          <div key={dup} aria-hidden={dup === 1} className="flex shrink-0 items-center gap-14 pr-14 sm:gap-20 sm:pr-20">
            {track.map((word, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="shrink-0 text-[18px] font-medium tracking-[-0.01em] text-ink/70 transition-colors hover:text-terra sm:text-[20px]"
              >
                {word}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function MomoBadge() {
  return (
    <span className="group inline-flex items-center gap-2.5 text-ink/55 transition-colors hover:text-[#A50064]">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-ink/[0.07] font-bold tracking-tight text-ink/70 transition-colors group-hover:bg-[#A50064] group-hover:text-white">
        <span className="grid grid-cols-2 gap-[1.5px] text-[8.5px] leading-none font-extrabold">
          <span>m</span>
          <span>o</span>
          <span>m</span>
          <span>o</span>
        </span>
      </span>
      <span className="text-[17px] font-bold tracking-[-0.03em]">MoMo</span>
    </span>
  )
}

function BachKhoaBadge() {
  return (
    <span className="group inline-flex items-center gap-2.5 text-ink/55 transition-colors hover:text-[#004B8D]">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-ink/[0.07] text-ink/70 transition-colors group-hover:bg-[#004B8D] group-hover:text-white">
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden>
          <path d="M14 2.5L25 14L14 25.5L3 14L14 2.5Z" stroke="currentColor" strokeWidth="2.1" />
          <text x="14" y="17.5" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
            BK
          </text>
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-[-0.02em]">Bách Khoa</span>
        <span className="block text-[10px] font-medium tracking-[0.06em] uppercase opacity-75">HCMUT · VNU</span>
      </span>
    </span>
  )
}

function UtsBadge() {
  return (
    <span className="group inline-flex items-center gap-2.5 text-ink/55 transition-colors hover:text-[#0F4BEB]">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-ink/[0.07] text-[12px] font-black tracking-[0.04em] text-ink/70 transition-colors group-hover:bg-[#0F4BEB] group-hover:text-white">
        UTS
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-[-0.02em]">UTS</span>
        <span className="block text-[10px] font-medium tracking-[0.04em] opacity-75">Sydney</span>
      </span>
    </span>
  )
}

export function PartnerLogoMarquee({ label }: { label: string }) {
  const items = [0, 1, 2, 3]
  return (
    <div className="mt-10 sm:mt-14">
      <p className="mb-4 text-center text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">{label}</p>
      <div
        className="relative overflow-hidden py-3"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
        }}
      >
        <div className="savory-marquee-slow flex w-max items-center hover:[animation-play-state:paused]">
          {[0, 1].map((dup) => (
            <div key={dup} aria-hidden={dup === 1} className="flex shrink-0 items-center">
              {items.map((k) => (
                <div key={`${dup}-${k}`} className="flex shrink-0 items-center gap-12 px-6 sm:gap-16 sm:px-8">
                  <MomoBadge />
                  <BachKhoaBadge />
                  <UtsBadge />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
