'use client'

import type { ButtonHTMLAttributes, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/format'

type Variant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'soft' | 'glass'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark shadow-[0_8px_18px_-8px_rgba(34,179,94,0.7)]',
  dark: 'bg-[#141414] text-white hover:bg-black',
  secondary: 'bg-white text-ink ring-1 ring-ink/[0.08] hover:bg-cream',
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  soft: 'bg-brand-wash text-brand-dark hover:bg-[#d5efdf]',
  glass: 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15 backdrop-blur',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-[14px] gap-1.5',
  md: 'h-12 px-5 text-[15px] gap-2',
  lg: 'h-14 px-7 text-[16px] gap-2',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  to?: string
  block?: boolean
  icon?: ReactNode
  trailing?: ReactNode
}

export function Button({ variant = 'primary', size = 'md', to, block, icon, trailing, className, children, ...rest }: Props) {
  const cls = cn(
    'inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap select-none transition-all duration-200 active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra',
    variants[variant],
    sizes[size],
    block && 'w-full',
    className,
  )
  const content = (
    <>
      {icon}
      {children}
      {trailing}
    </>
  )
  if (to) {
    return (
      <Link href={to} className={cls}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" className={cls} {...rest}>
      {content}
    </button>
  )
}
