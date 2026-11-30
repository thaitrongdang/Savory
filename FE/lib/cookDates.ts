/**
 * Ngày nấu theo NGÀY THẬT (YYYY-MM-DD, giờ Việt Nam), chọn tự do trong 2 tuần kể từ hôm nay, tối đa 7 ngày.
 * Thực đơn đánh số bữa theo thứ tự ngày nấu: day 0 = ngày nấu đầu tiên, day 1 = ngày thứ hai...
 */
import { todayDayIndex, vnNow } from './calendar'

export const MAX_COOK_DAYS = 7
/** Chỉ cho chọn trong 14 ngày tới, để giá siêu thị và thực đơn không bị cũ. */
export const PICK_WINDOW_DAYS = 14

const DAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const DAY_SHORT_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
const DAY_LONG_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const todayIso = (now = new Date()) => vnNow(now).toISOString().slice(0, 10)

export function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** 0 = Thứ Hai ... 6 = Chủ Nhật */
export function weekdayOf(iso: string): number {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay()
  return dow === 0 ? 6 : dow - 1
}

export const dayNumberOf = (iso: string) => Number(iso.slice(8, 10))
export const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
export const dayShortOf = (iso: string, lang: string) => (lang === 'en' ? DAY_SHORT_EN : DAY_SHORT)[weekdayOf(iso)]
export const dayLongOf = (iso: string, lang: string) => `${(lang === 'en' ? DAY_LONG_EN : DAY_LONG)[weekdayOf(iso)]}, ${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`

/** Các ngày của tuần này, từ hôm nay tới Chủ Nhật. */
export function thisWeekFromToday(now = new Date()): string[] {
  const t = todayIso(now)
  return Array.from({ length: 7 - todayDayIndex(now) }, (_, i) => addDaysIso(t, i))
}

/** Thứ Hai tuần này (kể cả các ngày đã qua) → Chủ Nhật, để vẽ hàng chip tuần này. */
export function thisWeekAll(now = new Date()): string[] {
  const monday = addDaysIso(todayIso(now), -todayDayIndex(now))
  return Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i))
}

/** Ngày được phép chọn: hôm nay → 13 ngày tới. */
export function isPickable(iso: string, now = new Date()): boolean {
  const t = todayIso(now)
  return iso >= t && iso <= addDaysIso(t, PICK_WINDOW_DAYS - 1)
}

/** Lọc ngày đã qua / ngoài khung, bỏ trùng, sắp tăng dần, tối đa 7. */
export function normalizeCookDates(dates: string[], now = new Date()): string[] {
  return [...new Set(dates)].filter((d) => isPickable(d, now)).sort().slice(0, MAX_COOK_DAYS)
}

/** Đổi các thứ trong tuần (0..6) của hồ sơ cũ sang ngày thật tuần này, chỉ giữ từ hôm nay. */
export function datesFromWeekdays(weekdays: number[], now = new Date()): string[] {
  const week = thisWeekAll(now)
  return normalizeCookDates(weekdays.map((d) => week[d]).filter(Boolean), now)
}

/** "Tuần 01/12 – 09/12" theo ngày nấu đầu và cuối. */
export function cycleLabel(dates: string[], lang: string): string {
  if (!dates.length) return ''
  const range = `${ddmm(dates[0])} – ${ddmm(dates[dates.length - 1])}`
  return lang === 'en' ? `Cycle ${range}` : `Tuần ${range}`
}
