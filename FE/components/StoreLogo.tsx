import type { StoreId } from '@/lib/types'
import { cn } from '@/lib/format'

/** Brand-coloured wordmark badges for the 4 supermarket chains (typographic, no copied logos). */
const BRANDS: Record<StoreId, { bg: string; fg: string; text: string; cls?: string }> = {
  bhx: { bg: '#0A8F3C', fg: '#FFD400', text: 'BHX', cls: 'tracking-[-0.02em]' },
  go: { bg: '#E2231A', fg: '#FFFFFF', text: 'GO!', cls: 'italic tracking-[-0.04em]' },
  coop: { bg: '#0057A8', fg: '#FFFFFF', text: 'co.op', cls: 'lowercase tracking-[-0.03em]' },
  winmart: { bg: '#C8102E', fg: '#FFFFFF', text: 'Win', cls: 'tracking-[-0.02em]' },
}

export function StoreLogo({ id, size = 36, className }: { id: StoreId; size?: number; className?: string }) {
  const b = BRANDS[id]
  return (
    <span
      aria-hidden
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[11px] font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.12)]', b.cls, className)}
      style={{ width: size, height: size, background: b.bg, color: b.fg, fontSize: size * (b.text.length > 3 ? 0.3 : 0.34) }}
    >
      {id === 'bhx' && <span className="absolute -right-1 -bottom-1 h-3 w-3 rounded-full bg-[#FFD400]/90" />}
      {id === 'winmart' && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#FFC72C]" />}
      <span className="relative">{b.text}</span>
    </span>
  )
}
