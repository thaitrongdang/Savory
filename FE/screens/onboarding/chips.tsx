import { useId, useMemo, useRef, useState } from 'react'
import {
  Amphora,
  Bean,
  Bone,
  Box,
  Candy,
  Check,
  Cherry,
  CircleDot,
  Droplet,
  Drumstick,
  Egg,
  Fish,
  Flame,
  Ham,
  LeafyGreen,
  Milk,
  Nut,
  Package,
  Plus,
  Search,
  Shell,
  Sparkle,
  Sprout,
  Tag,
  Torus,
  Umbrella,
  Utensils,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import { searchIngredients } from '@/lib/ai/dietary-catalog'
import { cn } from '@/lib/format'
import { useLang } from '@/state/LanguageContext'

type Tint = 'terra' | 'amber' | 'info' | 'herb' | 'alert' | 'neutral'

/** Ingredient → icon + pastel tint. Unknown (custom) entries fall back to a tag icon. */
export const INGREDIENT_ICON: Record<string, [LucideIcon, Tint]> = {
  Tôm: [Shell, 'terra'],
  Cua: [Shell, 'amber'],
  Cá: [Fish, 'info'],
  'Đậu phộng': [Nut, 'amber'],
  Sữa: [Milk, 'info'],
  Trứng: [Egg, 'amber'],
  Gluten: [Wheat, 'amber'],
  'Đậu nành': [Bean, 'herb'],
  'Hành tây': [Torus, 'terra'],
  'Đồ cay': [Flame, 'alert'],
  'Khổ qua': [LeafyGreen, 'herb'],
  'Nội tạng': [Bone, 'neutral'],
  Nấm: [Umbrella, 'amber'],
  'Rau mùi': [Sprout, 'herb'],
  Muối: [Sparkle, 'info'],
  Đường: [Candy, 'terra'],
  'Nước mắm': [Amphora, 'amber'],
  'Dầu ăn': [Droplet, 'amber'],
  'Hạt nêm': [Package, 'herb'],
  Tiêu: [CircleDot, 'neutral'],
  Gạo: [Wheat, 'amber'],
  'Trứng gà': [Egg, 'amber'],
  'Thịt heo': [Ham, 'terra'],
  'Ức gà': [Drumstick, 'amber'],
  'Cà chua': [Cherry, 'alert'],
  'Hành tỏi': [Sprout, 'herb'],
  'Cải xanh': [LeafyGreen, 'herb'],
  'Mì Ý': [Utensils, 'amber'],
  'Đậu hũ': [Box, 'neutral'],
  'Sữa tươi': [Milk, 'info'],
}

const tints: Record<Tint, string> = {
  terra: 'bg-terra-wash text-terra',
  amber: 'bg-amber-wash text-amber',
  info: 'bg-info-wash text-info',
  herb: 'bg-herb-wash text-herb',
  alert: 'bg-alert-wash text-alert',
  neutral: 'bg-ink/[0.06] text-ink',
}

export function IngredientIcon({ name, size = 26, onDark }: { name: string; size?: number; onDark?: boolean }) {
  const [Icon, tint] = INGREDIENT_ICON[name] ?? [Tag, 'neutral']
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full transition-colors', onDark ? 'bg-white/20 text-white' : tints[tint])} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.55)} strokeWidth={1.8} />
    </span>
  )
}

export function IconChip({ label, active, tone, onClick, className }: { label: string; active: boolean; tone: 'alert' | 'amber' | 'ink'; onClick: () => void; className?: string }) {
  const activeCls = tone === 'alert' ? 'bg-alert text-white ring-alert' : tone === 'amber' ? 'bg-amber text-white ring-amber' : 'bg-ink text-white ring-ink'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full pr-3.5 pl-1.5 text-[14px] font-medium ring-1 transition-all duration-300',
        active ? activeCls : 'bg-white text-ink ring-ink/10 hover:ring-ink/25',
        className,
      )}
    >
      <IngredientIcon name={label} onDark={active} />
      {label}
      {active && <Check size={13} strokeWidth={2.4} className="animate-pop -mr-0.5" />}
    </button>
  )
}

export function AddCustom({ placeholder, onAdd, existing }: { placeholder: string; onAdd: (v: string) => void; existing: string[] }) {
  const { lang, t } = useLang()
  const listboxId = useId()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const blurTimer = useRef<number>(undefined)

  const suggestions = useMemo(() => {
    const q = text.trim()
    if (!q) return []
    const existingLower = new Set(existing.map((e) => e.toLowerCase()))
    return searchIngredients(q, lang, 6).filter(
      (s) => !existingLower.has(s.name_vi.toLowerCase()) && !existingLower.has(s.name_en.toLowerCase()),
    )
  }, [text, lang, existing])

  const commitValue = (rawVal: string) => {
    const v = rawVal.trim().replace(/\s+/g, ' ')
    if (!v) return
    const label = v.charAt(0).toUpperCase() + v.slice(1)
    if (existing.some((e) => e.toLowerCase() === label.toLowerCase())) {
      setError(t('Mục này đã có trong danh sách.', 'Already in your list.'))
      return
    }
    onAdd(label)
    setText('')
    setError('')
    setOpen(false)
    setActiveIdx(-1)
  }

  const showDropdown = open && suggestions.length > 0

  return (
    <div className="relative mt-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={15} strokeWidth={1.9} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={showDropdown && activeIdx >= 0 ? `${listboxId}-${activeIdx}` : undefined}
            aria-autocomplete="list"
            value={text}
            onFocus={() => {
              window.clearTimeout(blurTimer.current)
              setOpen(true)
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => setOpen(false), 140)
            }}
            onChange={(e) => {
              setText(e.target.value)
              setError('')
              setOpen(true)
              setActiveIdx(-1)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && suggestions.length > 0) {
                e.preventDefault()
                setOpen(true)
                setActiveIdx((i) => (i + 1) % suggestions.length)
              } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
                e.preventDefault()
                setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
              } else if (e.key === 'Escape') {
                setOpen(false)
                setActiveIdx(-1)
              } else if (e.key === 'Enter') {
                e.preventDefault()
                if (showDropdown && activeIdx >= 0 && suggestions[activeIdx]) {
                  // Lưu tên tiếng Việt chuẩn hóa để đồng bộ với DB, UI tự dịch khi bật EN
                  commitValue(lang === 'en' ? suggestions[activeIdx].name_en : suggestions[activeIdx].name_vi)
                } else {
                  commitValue(text)
                }
              }
            }}
            placeholder={placeholder}
            maxLength={40}
            className="h-11 w-full rounded-full border border-ink/10 bg-white pr-4 pl-9 text-[14px] outline-none transition-all placeholder:text-muted/70 focus:border-terra focus:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]"
          />
        </div>
        <button
          type="button"
          onClick={() => commitValue(text)}
          disabled={!text.trim()}
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-ink px-4 text-[14px] font-medium text-white transition-opacity disabled:opacity-30"
        >
          <Plus size={15} strokeWidth={2} /> {t('Thêm', 'Add')}
        </button>
      </div>

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="animate-fade-in absolute right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-[20px] border border-ink/10 bg-white p-1.5 shadow-[0_12px_32px_rgba(25,26,24,0.14)]"
        >
          {suggestions.map((item, idx) => {
            const active = idx === activeIdx
            const primary = lang === 'en' ? item.name_en : item.name_vi
            const secondary = lang === 'en' ? item.name_vi : item.name_en
            return (
              <li
                key={item.id}
                id={`${listboxId}-${idx}`}
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault()
                  commitValue(primary)
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-left transition-colors',
                  active ? 'bg-cream text-ink' : 'text-ink hover:bg-cream/70',
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <IngredientIcon name={item.name_vi} size={26} />
                  <span className="truncate text-[14px] font-medium">{primary}</span>
                </span>
                <span className="shrink-0 truncate text-[12px] text-muted">{secondary}</span>
              </li>
            )
          })}
        </ul>
      )}

      {error && <p className="mt-1.5 px-4 text-[12px] text-alert">{error}</p>}
    </div>
  )
}
