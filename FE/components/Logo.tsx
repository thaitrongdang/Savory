import { ChefHat } from 'lucide-react'
import { cn } from '@/lib/format'

export function Logo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-terra text-white">
        <ChefHat size={17} strokeWidth={1.8} />
      </span>
      <span className={cn('text-[19px] font-semibold tracking-[-0.03em]', dark ? 'text-white' : 'text-ink')}>savory</span>
    </span>
  )
}
