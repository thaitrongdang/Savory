import type { InputHTMLAttributes } from 'react'
import { cn, groupDigits, sanitizeDigits } from '@/lib/format'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  /** Raw digit string; "" means empty. */
  value: string
  onChange: (digits: string) => void
  /** Show thousands separators (money). */
  group?: boolean
}

/** Text-based numeric input: digits only, no sticky leading zero, can be cleared completely. */
export function NumberInput({ value, onChange, group, className, ...rest }: Props) {
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={group ? groupDigits(value) : value}
      onChange={(e) => onChange(sanitizeDigits(e.target.value))}
      onFocus={(e) => e.currentTarget.select()}
      className={cn('tabular bg-transparent outline-none placeholder:text-muted/60', className)}
    />
  )
}
