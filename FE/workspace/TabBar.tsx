'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, ShoppingBasket, User, UtensilsCrossed, Wallet } from 'lucide-react'
import { useApp } from '@/state/AppStore'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'
import { useMediaQuery } from './useMedia'

const ALL_TABS = [
  { to: '/workspace/plan', label: 'Thực đơn', labelEn: 'Plan', icon: UtensilsCrossed },
  { to: '/workspace/recipes', label: 'Công thức', labelEn: 'Recipes', icon: BookOpen },
  { to: '/workspace/cart', label: 'Giỏ hàng', labelEn: 'Cart', icon: ShoppingBasket, badge: true },
  { to: '/workspace/wallet', label: 'Ví', labelEn: 'Wallet', icon: Wallet },
  { to: '/workspace/profile', label: 'Tài khoản', labelEn: 'Account', icon: User, mobileOnly: true },
]

export function TabBar() {
  const { cart, excluded } = useApp()
  const { lang } = useLang()
  const desktop = useMediaQuery('(min-width: 768px)')
  const pathname = usePathname()
  const count = cart.items.length - excluded.length
  const tabs = desktop ? ALL_TABS.filter((t) => !t.mobileOnly) : ALL_TABS
  return (
    <nav className="relative z-20 flex shrink-0 border-t border-ink/[0.06] bg-white/85 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),22px)] backdrop-blur-xl" aria-label="Điều hướng chính">
      {tabs.map((t) => {
        const isActive =
          pathname === t.to ||
          pathname.startsWith(`${t.to}/`) ||
          (t.to === '/workspace/recipes' && pathname.startsWith('/workspace/recipe/')) ||
          (t.to === '/workspace/cart' && pathname.startsWith('/workspace/pay/'))
        return (
          <Link
            key={t.to}
            href={t.to}
            className={cn('relative flex flex-1 flex-col items-center gap-1 py-0.5 transition-colors', isActive ? 'text-brand-dark' : 'text-muted hover:text-ink')}
          >
            <span className={cn('relative flex h-8 w-14 items-center justify-center rounded-full transition-colors', isActive && 'bg-lime')}>
              <t.icon size={21} strokeWidth={isActive ? 1.9 : 1.6} />
              {t.badge && count > 0 && (
                <span className="tabular absolute -top-1 right-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-terra px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                  {count}
                </span>
              )}
            </span>
            <span className={cn('text-[11px]', isActive ? 'font-semibold' : 'font-medium')}>{lang === 'en' ? t.labelEn : t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
