/**
 * Real-time Vietnam (UTC+7) calendar helpers for Savory.
 * Day indices follow Monday = 0, Tuesday = 1, ..., Sunday = 6.
 */

const VN_OFFSET_MS = 7 * 3600_000

/** Current wall-clock time in Vietnam represented as UTC fields on a Date object. */
export function vnNow(now = new Date()): Date {
  return new Date(now.getTime() + VN_OFFSET_MS)
}

/** Today's weekday index in Vietnam: 0 = Mon (T2) ... 6 = Sun (CN). */
export function todayDayIndex(now = new Date()): number {
  const dow = vnNow(now).getUTCDay() // 0 = Sun, 1 = Mon, ...
  return dow === 0 ? 6 : dow - 1
}

/** ISO week key in Vietnam timezone, e.g. "2026-W48". */
export function currentVnIsoWeekKey(now = new Date()): string {
  const d = vnNow(now)
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Real Monday..Sunday calendar metadata for the current Vietnam week. */
export function currentWeekMeta(now = new Date()) {
  const vn = vnNow(now)
  const todayIdx = todayDayIndex(now)
  const monday = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - todayIdx))

  const dayNumbers: number[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getTime() + i * 86400_000)
    dayNumbers.push(d.getUTCDate())
  }
  const sunday = new Date(monday.getTime() + 6 * 86400_000)
  const range = `${pad2(monday.getUTCDate())}/${pad2(monday.getUTCMonth() + 1)} – ${pad2(sunday.getUTCDate())}/${pad2(sunday.getUTCMonth() + 1)}`

  return {
    todayIdx,
    dayNumbers,
    weekLabel: `Tuần ${range}`,
    weekLabelEn: `Week ${range}`,
    weekKey: currentVnIsoWeekKey(now),
  }
}

/** True if dayIdx (0..6) has already passed in the current Vietnam week. */
export function isPastDay(dayIdx: number, now = new Date()): boolean {
  return dayIdx < todayDayIndex(now)
}

/** Keep only today and upcoming days in the current week; guarantees at least [todayIdx] if empty. */
export function filterUpcomingDays(days: number[], now = new Date()): number[] {
  const todayIdx = todayDayIndex(now)
  const upcoming = [...new Set(days)].filter((d) => d >= todayIdx && d <= 6).sort((a, b) => a - b)
  return upcoming.length > 0 ? upcoming : [todayIdx]
}

/**
 * True if a user's active meal plan has finished its cooking cycle:
 * 1) A new calendar week (Monday) has started, OR
 * 2) Today has already passed the LAST cooking day selected in the plan
 *    (e.g. user only planned Mon–Wed [0,1,2] and today is Thu [3] -> auto-reset!).
 */
export function isPlanCycleFinished(
  plan: { meals: Array<{ day: number }>; dates?: string[] } | null | undefined,
  savedWeekKey: string | undefined,
  now = new Date(),
): boolean {
  // Ngày nấu tự chọn (có thể vắt sang tuần sau): chỉ hết chu kỳ khi đã qua ngày nấu cuối cùng.
  if (plan?.dates?.length && plan.meals.length) {
    const lastDay = Math.max(...plan.meals.map((m) => m.day))
    const lastDate = plan.dates[Math.min(lastDay, plan.dates.length - 1)]
    return vnNow(now).toISOString().slice(0, 10) > lastDate
  }
  const thisWeek = currentVnIsoWeekKey(now)
  if (savedWeekKey && savedWeekKey !== thisWeek) return true
  if (!plan || plan.meals.length === 0) return false
  const lastPlannedDay = Math.max(...plan.meals.map((m) => m.day))
  return todayDayIndex(now) > lastPlannedDay
}

/** Thứ Hai của tuần hiện tại (giờ Việt Nam), dạng YYYY-MM-DD — khớp với meal_plans.week_start. */
export function currentMondayIso(now = new Date()): string {
  const vn = vnNow(now)
  const monday = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - todayDayIndex(now)))
  return monday.toISOString().slice(0, 10)
}
