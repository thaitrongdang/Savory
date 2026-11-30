import { useEffect, useRef, useState } from 'react'
import { cn, formatMoney } from '@/lib/format'

interface Props {
  value: number
  sign?: boolean
  /** Count smoothly from the previous value when it changes. */
  animate?: boolean
  duration?: number
  className?: string
}

export function MoneyText({ value, sign, animate, duration = 900, className }: Props) {
  const [shown, setShown] = useState(value)
  const fromRef = useRef(value)

  useEffect(() => {
    if (!animate) {
      setShown(value)
      fromRef.current = value
      return
    }
    const from = fromRef.current
    if (from === value) return
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = from + (value - from) * eased
      setShown(v)
      fromRef.current = v
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, animate, duration])

  return <span className={cn('tabular whitespace-nowrap', className)}>{formatMoney(animate && shown !== value ? Math.round(shown / 1000) * 1000 : value, { sign })}</span>
}
