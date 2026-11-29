import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/format'

export type Tone = 'terra' | 'herb' | 'info' | 'alert' | 'amber' | 'ink' | 'white' | 'neutral'

const tones: Record<Tone, string> = {
  terra: 'bg-terra-wash text-terra-dark',
  herb: 'bg-herb-wash text-herb',
  info: 'bg-info-wash text-info',
  alert: 'bg-alert-wash text-alert',
  amber: 'bg-amber-wash text-amber',
  ink: 'bg-ink text-white',
  white: 'bg-white text-ink shadow-[0_2px_8px_rgba(0,0,0,0.12)]',
  neutral: 'bg-ink/[0.05] text-muted',
}

export function Badge({ tone = 'neutral', className, children, icon }: { tone?: Tone; className?: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium leading-none whitespace-nowrap', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

const iconTones: Record<Tone, string> = {
  terra: 'bg-terra-wash text-terra',
  herb: 'bg-herb-wash text-herb',
  info: 'bg-info-wash text-info',
  alert: 'bg-alert-wash text-alert',
  amber: 'bg-amber-wash text-amber',
  ink: 'bg-ink text-white',
  white: 'bg-white text-ink',
  neutral: 'bg-ink/[0.05] text-ink',
}

/** Hairline lucide icon inside a soft pastel circle. */
export function IconBadge({ icon: Icon, tone = 'terra', size = 40, className }: { icon: LucideIcon; tone?: Tone; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full', iconTones[tone], className)} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.45)} strokeWidth={1.6} />
    </span>
  )
}
