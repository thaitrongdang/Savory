'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Globe } from 'lucide-react'
import { cn } from '@/lib/format'

export type Lang = 'vi' | 'en'

interface LangContextValue {
  lang: Lang
  setLang: (l: Lang) => void
  toggleLang: () => void
  /** Returns exact Vietnamese string when `lang === 'vi'`, or English translation when `lang === 'en'`. */
  t: (vi: string, en: string) => string
}

const STORAGE_KEY = 'savory:lang'

const LangCtx = createContext<LangContextValue>({
  lang: 'vi',
  setLang: () => {},
  toggleLang: () => {},
  t: (vi) => vi,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('vi')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'en' || saved === 'vi') setLangState(saved)
    } catch {
      /* ignore storage errors */
    }
  }, [])

  const setLang = (next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
    }
  }

  const toggleLang = () => setLang(lang === 'vi' ? 'en' : 'vi')
  const t = (vi: string, en: string) => (lang === 'en' ? en : vi)

  return <LangCtx.Provider value={{ lang, setLang, toggleLang, t }}>{children}</LangCtx.Provider>
}

export function useLang() {
  return useContext(LangCtx)
}

/** Compact segmented VI | EN switcher pill */
export function LanguageToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { lang, setLang } = useLang()
  return (
    <div
      role="group"
      aria-label="Chọn ngôn ngữ / Language"
      className={cn(
        'inline-flex items-center rounded-full bg-cream p-0.5 text-[11.5px] font-semibold ring-1 ring-ink/[0.08]',
        className,
      )}
    >
      {!compact && <Globe size={13} className="ml-2 mr-1 text-muted" />}
      <button
        type="button"
        onClick={() => setLang('vi')}
        aria-pressed={lang === 'vi'}
        className={cn(
          'rounded-full px-2.5 py-1 transition-all',
          lang === 'vi' ? 'bg-ink text-white shadow-xs' : 'text-muted hover:text-ink',
        )}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cn(
          'rounded-full px-2.5 py-1 transition-all',
          lang === 'en' ? 'bg-ink text-white shadow-xs' : 'text-muted hover:text-ink',
        )}
      >
        EN
      </button>
    </div>
  )
}
