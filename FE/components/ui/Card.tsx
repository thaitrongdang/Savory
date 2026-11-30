import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/format'

interface Props extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  radius?: 'md' | 'lg' | 'xl'
}

const pads = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-8' }
const radii = { md: 'rounded-[26px]', lg: 'rounded-[28px]', xl: 'rounded-[32px]' }

export function Card({ padding = 'md', radius = 'md', className, ...rest }: Props) {
  return <div className={cn('bg-white shadow-card', pads[padding], radii[radius], className)} {...rest} />
}
