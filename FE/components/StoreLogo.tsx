import type { StoreId } from '@/lib/types'
import { cn } from '@/lib/format'

/** Brand-coloured wordmark badges for Co.op Online & GO! (typographic, no copied logos). */
const BRANDS: Record<StoreId, { bg: string; fg: string; text: string; cls?: string }> = {
  go: { bg: '#E2231A', fg: '#FFFFFF', text: 'GO!', cls: 'italic tracking-[-0.04em]' },
  coop: { bg: '#0057A8', fg: '#FFFFFF', text: 'co.op', cls: 'lowercase tracking-[-0.03em]' },
}

export function StoreLogo({ id, size = 36, className }: { id: StoreId; size?: number; className?: string }) {
  const b = BRANDS[id]
  return (
    <span
      aria-hidden
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[11px] font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.12)]', b.cls, className)}
      style={{ width: size, height: size, background: b.bg, color: b.fg, fontSize: size * (b.text.length > 3 ? 0.3 : 0.34) }}
    >
      <span className="relative">{b.text}</span>
    </span>
  )
}
