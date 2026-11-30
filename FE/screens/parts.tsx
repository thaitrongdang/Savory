'use client'

import type { ReactNode } from 'react'
import { ArrowLeft, Clock } from 'lucide-react'
import type { Recipe } from '@/lib/types'
import { Badge, MoneyText } from '@/components/ui'
import Link from 'next/link'
import { Logo } from '@/components/Logo'
import { useLang } from '@/state/LanguageContext'
import { trRecipeTitle } from '@/lib/i18n/en'
import { cn } from '@/lib/format'

export const focusCls = (focus: string | undefined, key: string) => (focus === key ? 'demo-focus' : '')

export function AppHeader({
  eyebrow,
  title,
  right,
  onBack,
  backLabel = 'Quay lại',
  className,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  right?: ReactNode
  /** Renders a circular ArrowLeft button above the title. */
  onBack?: () => void
  backLabel?: string
  className?: string
}) {
  return (
    <header className={cn('px-5 pt-3.5 pb-4', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            title={backLabel}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white pr-4 pl-3 text-[13px] font-medium text-ink transition-colors hover:bg-cream-deep"
          >
            <ArrowLeft size={15} strokeWidth={1.9} />
            <span>{backLabel}</span>
          </button>
        ) : (
          <Link href="/workspace/plan" aria-label="Về Thực đơn">
            <Logo className="h-[22px] sm:h-[24px]" />
          </Link>
        )}
        {onBack && (
          <Link href="/workspace/plan" aria-label="Về Thực đơn">
            <Logo className="h-[20px]" />
          </Link>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="text-[13px] text-muted">{eyebrow}</p>}
          <h1 className="mt-1 text-[28px] leading-[1.14] font-bold tracking-[-0.03em]">{title}</h1>
        </div>
        {right}
      </div>
    </header>
  )
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[18px] font-bold tracking-[-0.02em]">{children}</h2>
      {aside}
    </div>
  )
}

/** Full-bleed 16:10 food photo card with a dark bottom scrim. */
export function MealCard({
  recipe,
  label,
  cost,
  onClick,
  className,
}: {
  recipe: Recipe
  label?: string
  cost: number
  onClick?: () => void
  className?: string
}) {
  const { lang, t } = useLang()
  const title = trRecipeTitle(recipe.id, recipe.title, lang)
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('group relative block aspect-[16/10] w-full overflow-hidden rounded-[22px] text-left shadow-card', className)}
    >
      <img src={recipe.image} alt={title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      {label && (
        <Badge tone="white" className="absolute top-3 left-3">
          {label}
        </Badge>
      )}
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="text-[18px] leading-[1.18] font-semibold tracking-[-0.02em]">{title}</p>
        <div className="mt-1.5 flex items-center gap-3 text-[13px] text-white/85">
          <span className="inline-flex items-center gap-1">
            <Clock size={13} strokeWidth={1.8} /> {recipe.cookMinutes} {t('phút', 'min')}
          </span>
          <span className="h-1 w-1 rounded-full bg-white/50" />
          <MoneyText value={cost} />
        </div>
      </div>
    </button>
  )
}

export function StickyCta({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-cream via-cream/95 to-cream/0 px-5 pt-6 pb-5">{children}</div>
}
