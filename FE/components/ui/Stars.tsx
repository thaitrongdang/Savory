import { Star } from 'lucide-react'
import { cn } from '@/lib/format'

interface Props {
  value: number
  onChange?: (v: number) => void
  size?: number
  className?: string
  focusIndex?: number
}

export function Stars({ value, onChange, size = 18, className, focusIndex }: Props) {
  return (
    <div className={cn('inline-flex items-center gap-1', className)} role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(value)
        const star = <Star size={size} strokeWidth={1.6} className={cn('transition-all duration-300', filled ? 'fill-gold text-gold scale-100' : 'text-ink/20')} />
        return onChange ? (
          <button
            key={n}
            type="button"
            aria-label={`${n} sao`}
            onClick={() => onChange(n)}
            className={cn('rounded-full p-1 transition-transform active:scale-90', focusIndex === n && 'demo-focus')}
          >
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        )
      })}
    </div>
  )
}
