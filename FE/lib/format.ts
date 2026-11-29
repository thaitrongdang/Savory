const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

/** 600000 -> "600.000đ" */
export function formatMoney(value: number, opts: { sign?: boolean } = {}) {
  const abs = vnd.format(Math.round(Math.abs(value)))
  const sign = value < 0 ? '−' : opts.sign && value > 0 ? '+' : ''
  return `${sign}${abs}đ`
}

export const DAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const DAY_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const SLOT_LABEL = { sang: 'Bữa sáng', trua: 'Bữa trưa', toi: 'Bữa tối' } as const

export const GOAL_LABEL = {
  can_bang: 'Giữ cân & ăn cân bằng',
  giam_can: 'Giảm cân nhẹ nhàng',
  tang_co: 'Tăng cơ / Tăng cân',
} as const

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

export function formatAmount(n: number) {
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toString().replace('.', ',')
}

/** Keep digits only and drop leading zeros, but allow a fully empty string. */
export function sanitizeDigits(raw: string) {
  return raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
}

/** "600000" -> "600.000" for display inside money inputs ("" stays ""). */
export function groupDigits(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}
