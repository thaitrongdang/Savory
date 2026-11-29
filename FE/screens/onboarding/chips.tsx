import { useState } from 'react'
import {
  Bean,
  Bone,
  Candy,
  Check,
  Cherry,
  CircleDot,
  Drumstick,
  Droplet,
  Egg,
  Fish,
  Flame,
  Ham,
  LeafyGreen,
  Milk,
  Nut,
  Package,
  Plus,
  Shell,
  Sparkle,
  Sprout,
  Tag,
  Torus,
  Umbrella,
  Utensils,
  Wheat,
  Amphora,
  Box,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/format'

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
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const submit = () => {
    const v = text.trim().replace(/\s+/g, ' ')
    if (!v) return
    const label = v.charAt(0).toUpperCase() + v.slice(1)
    if (existing.some((e) => e.toLowerCase() === label.toLowerCase())) {
      setError('Mục này đã có trong danh sách.')
      return
    }
    onAdd(label)
    setText('')
    setError('')
  }
  return (
    <div className="mt-3">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder={placeholder}
          maxLength={30}
          className="h-11 min-w-0 flex-1 rounded-full border border-ink/10 bg-white px-4 text-[14px] outline-none transition-all placeholder:text-muted/70 focus:border-terra focus:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!text.trim()}
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-ink px-4 text-[14px] font-medium text-white transition-opacity disabled:opacity-30"
        >
          <Plus size={15} strokeWidth={2} /> Thêm
        </button>
      </div>
      {error && <p className="mt-1.5 px-4 text-[12px] text-alert">{error}</p>}
    </div>
  )
}
