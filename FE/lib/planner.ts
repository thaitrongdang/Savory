import type { MealSlot, PlanMeal, Profile, Recipe, WeeklyPlan } from './types'
import { CUISINES, DIETS, defaultProfile, defaultTaste, recipes, recipeById } from '@/data/mock'
import { GOAL_LABEL, formatAmount, formatMoney } from './format'
import { currentWeekMeta } from './calendar'
import { cycleLabel, dayNumberOf } from './cookDates'

const initialWeek = currentWeekMeta()
export const WEEK_LABEL = initialWeek.weekLabel
export const WEEK_DAY_NUMBERS = initialWeek.dayNumbers
export const SLOT_ORDER: MealSlot[] = ['sang', 'trua', 'toi']
const CATALOG_SIZE = 214

export const portionsOf = (p: Pick<Profile, 'adults' | 'children'>) => p.adults + p.children * 0.5

const lc = (s: string) => s.toLowerCase().trim()
const mentions = (r: Recipe, term: string) => r.ingredients.some((i) => lc(i.name).includes(lc(term))) || lc(r.title).includes(lc(term))

/** Hard block: listed allergen or any ingredient/title mention (covers custom allergies). */
export const isAllergic = (r: Recipe, allergies: string[]) => allergies.some((a) => r.allergens.includes(a) || mentions(r, a))
export const hasDislike = (r: Recipe, dislikes: string[]) => dislikes.some((d) => r.dislikeTags.includes(d) || mentions(r, d))

function cuisineMatch(r: Recipe, p: Profile) {
  const subs = p.cuisines[r.cuisine]
  if (!subs) return 0
  return subs.length === 0 || subs.includes(r.sub) ? 2 : 1
}

function score(r: Recipe, p: Profile, ratings: Record<string, number>) {
  let s = r.avgRating
  const hasCuisinePref = Object.keys(p.cuisines).length > 0
  if (hasCuisinePref) s += cuisineMatch(r, p) > 0 ? cuisineMatch(r, p) * 1.2 : -1.5
  const rated = ratings[r.id]
  if (rated) s += (rated - 3) * 1.2
  if (r.cookMinutes > p.maxCookMinutes) s -= 3
  if (!p.equipment.includes(r.equipmentId)) s -= 2.5
  s += r.pantryUses.filter((x) => p.pantry.includes(x)).length * 0.4
  if (p.goal === 'giam_can' && r.kcalPerServing < 450) s += 1
  if (p.goal === 'tang_co' && r.proteinG >= 30) s += 1
  if (p.diet !== 'binh_thuong' && r.diets.includes(p.diet)) s += 1
  return s
}

export function reasonFor(r: Recipe, p: Profile, ratings: Record<string, number> = {}) {
  const out: string[] = []
  const rated = ratings[r.id]
  if (rated && rated >= 4) out.push(`Bạn từng chấm ${rated} sao`)
  if (cuisineMatch(r, p) === 2) out.push(`Hợp khẩu vị ${r.cuisine === 'viet' ? r.sub.toLowerCase() : r.sub}`)
  const pantry = r.pantryUses.find((x) => p.pantry.includes(x) && !['Nước mắm', 'Tiêu', 'Dầu ăn'].includes(x))
  if (pantry) out.push(`Tận dụng ${pantry.toLowerCase()} có sẵn`)
  if (p.goal === 'giam_can' && r.kcalPerServing < 450) out.push('Ít calo, hợp mục tiêu giảm cân')
  if (p.goal === 'tang_co' && r.proteinG >= 30) out.push(`${r.proteinG}g đạm mỗi phần`)
  if (r.equipmentId === 'noi_chien' && p.equipment.includes('noi_chien')) out.push('Dùng nồi chiên không dầu của bạn')
  if (r.cookMinutes <= p.maxCookMinutes) out.push(`${r.cookMinutes} phút, trong giới hạn ${p.maxCookMinutes} phút`)
  if (p.allergies.length) out.push(`Không chứa ${p.allergies.slice(0, 2).join(', ').toLowerCase()}`)
  return out.slice(0, 2).join(' · ') || 'Cân bằng dinh dưỡng và vừa ngân sách'
}

function eligiblePool(p: Profile) {
  const safe = recipes.filter((r) => !isAllergic(r, p.allergies))
  let pool = p.diet === 'binh_thuong' ? safe : safe.filter((r) => r.diets.includes(p.diet))
  if (pool.length < 3) pool = safe
  const liked = pool.filter((r) => !hasDislike(r, p.dislikes))
  if (liked.length >= 3) pool = liked
  return { pool, blocked: recipes.length - safe.length }
}

const mealCost = (r: Recipe, portions: number) => Math.round((r.costPerServing * portions) / 1000) * 1000

function candidatesFor(pool: Recipe[], slot: MealSlot) {
  const c = pool.filter((r) => r.slots.includes(slot))
  return c.length ? c : pool
}

export function summarize(p: Profile, meals: PlanMeal[], savings: number) {
  const cuisineLabels = (Object.keys(p.cuisines) as Array<keyof Profile['cuisines']>).map((id) => {
    const subs = p.cuisines[id] ?? []
    const label = CUISINES.find((c) => c.id === id)?.label ?? ''
    return subs.length ? `${label} (${subs.join(', ').toLowerCase()})` : label
  })
  const parts = [`Savory chọn ${meals.length} bữa`]
  if (cuisineLabels.length) parts.push(`nghiêng về món ${cuisineLabels.join(', ')}`)
  parts.push(`nấu dưới ${p.maxCookMinutes} phút`)
  const tail = p.allergies.length ? ` và chặn hoàn toàn ${p.allergies.join(', ')}.` : '.'
  const money = savings >= 0 ? ` Dư dự kiến ${formatMoney(savings)} để bỏ ống.` : ` Đang vượt ${formatMoney(-savings)} — thử đổi vài món rẻ hơn.`
  return parts.join(', ') + tail + money
}

function finalize(p: Profile, meals: PlanMeal[], blocked: number, id: string): WeeklyPlan {
  const totalCost = meals.reduce((s, m) => s + m.cost, 0)
  const savings = p.weeklyBudget - totalCost
  const week = currentWeekMeta()
  const dates = p.cookDates?.length ? p.cookDates : undefined
  return {
    id,
    ...(dates ? { dates } : {}),
    weekLabel: dates ? cycleLabel(dates, 'vi') : week.weekLabel,
    dayNumbers: dates ? dates.map(dayNumberOf) : week.dayNumbers,
    budget: p.weeklyBudget,
    totalCost,
    savings,
    filteredOutCount: Math.round((blocked / recipes.length) * CATALOG_SIZE),
    portionsPerMeal: portionsOf(p),
    summary: summarize(p, meals, savings),
    meals,
  }
}

export function generatePlan(p: Profile, ratings: Record<string, number> = {}): WeeklyPlan {
  const { pool, blocked } = eligiblePool(p)
  const portions = portionsOf(p)
  const meals: PlanMeal[] = []
  if (pool.length > 0 && portions > 0) {
    const used: Record<string, number> = {}
    let prev = ''
    for (const day of [...p.cookDays].sort((a, b) => a - b)) {
      for (const slot of SLOT_ORDER.filter((s) => p.mealSlots.includes(s))) {
        const ranked = candidatesFor(pool, slot)
          .map((r) => ({ r, s: score(r, p, ratings) - (used[r.id] ?? 0) * 1.6 - (r.id === prev ? 4 : 0) }))
          .sort((a, b) => b.s - a.s)
        const r = ranked[0].r
        used[r.id] = (used[r.id] ?? 0) + 1
        prev = r.id
        meals.push({ id: `m${day}${slot}`, day, slot, recipeId: r.id, cost: mealCost(r, portions), kcal: r.kcalPerServing, reason: reasonFor(r, p, ratings) })
      }
    }
    // Budget pass: swap the priciest meals for cheaper ones until the week fits.
    let total = meals.reduce((s, m) => s + m.cost, 0)
    for (let guard = 0; total > p.weeklyBudget && guard < 60; guard++) {
      const order = [...meals].sort((a, b) => b.cost - a.cost)
      let changed = false
      for (const m of order) {
        const cheaper = candidatesFor(pool, m.slot)
          .filter((r) => mealCost(r, portions) < m.cost)
          .sort((a, b) => a.costPerServing - b.costPerServing)[0]
        if (cheaper) {
          const idx = meals.indexOf(m)
          const cost = mealCost(cheaper, portions)
          total += cost - m.cost
          meals[idx] = { ...m, recipeId: cheaper.id, cost, kcal: cheaper.kcalPerServing, reason: reasonFor(cheaper, p, ratings) }
          changed = true
          break
        }
      }
      if (!changed) break
    }
  }
  return finalize(p, meals, blocked, `plan_${Date.now()}`)
}

/** Swap one meal for another safe recipe while keeping the week within budget. */
export function swapMeal(plan: WeeklyPlan, mealId: string, p: Profile, ratings: Record<string, number> = {}): WeeklyPlan | null {
  const m = plan.meals.find((x) => x.id === mealId)
  if (!m) return null
  const { pool, blocked } = eligiblePool(p)
  const portions = plan.portionsPerMeal
  const sameDay = plan.meals.filter((x) => x.day === m.day && x.id !== m.id).map((x) => x.recipeId)
  const tried = [...(m.tried ?? []), m.recipeId]
  // Over budget already? Only allow cheaper dishes. Otherwise stay within the remaining room.
  const limit = plan.savings < 0 ? m.cost : p.weeklyBudget - (plan.totalCost - m.cost)
  const fits = (r: Recipe) => r.id !== m.recipeId && !sameDay.includes(r.id) && mealCost(r, portions) <= limit
  let options = candidatesFor(pool, m.slot).filter((r) => fits(r) && !tried.includes(r.id))
  let nextTried = tried
  if (!options.length) {
    options = candidatesFor(pool, m.slot).filter(fits)
    nextTried = [m.recipeId]
  }
  if (!options.length) return null
  const r = options.sort((a, b) => score(b, p, ratings) - score(a, p, ratings))[0]
  const meals = plan.meals.map((x) =>
    x.id === mealId ? { ...x, recipeId: r.id, cost: mealCost(r, portions), kcal: r.kcalPerServing, reason: reasonFor(r, p, ratings), tried: nextTried } : x,
  )
  return { ...finalize(p, meals, blocked, plan.id), filteredOutCount: plan.filteredOutCount }
}

export function aiStepsFor(p: Profile) {
  const people = [p.adults && `${p.adults} người lớn`, p.children && `${p.children} trẻ em`].filter(Boolean).join(' · ')
  const meals = p.mealSlots.length * p.cookDays.length
  return [
    { title: 'Đọc hồ sơ gia đình', detail: `${people || 'Chưa có thành viên'} · ${p.goal ? GOAL_LABEL[p.goal] : 'Không đặt mục tiêu'}` },
    { title: 'Chặn cứng món dị ứng', detail: p.allergies.length ? `Loại mọi món có ${p.allergies.join(', ').toLowerCase()}` : 'Không có dị ứng cần chặn' },
    { title: `Ghép ${meals} bữa cân bằng dinh dưỡng`, detail: `${formatAmount(portionsOf(p))} suất mỗi bữa · nấu ≤ ${p.maxCookMinutes} phút` },
    { title: 'So giá Co.op Online & GO!', detail: '3.621 sản phẩm giá thật' },
    { title: 'Tối ưu ngân sách tuần', detail: `Giữ dưới ${formatMoney(p.weeklyBudget)}` },
  ]
}

export function tasteInsight(p: Profile, ratings: Record<string, number>, traits: string[] = []) {
  const liked: string[] = []
  for (const c of CUISINES) {
    const subs = p.cuisines[c.id]
    if (subs) liked.push(...(subs.length ? subs.map((s) => (c.id === 'viet' ? `Món ${s.toLowerCase()}` : s)) : [`Món ${c.label}`]))
  }
  if (p.diet !== 'binh_thuong') liked.push(DIETS.find((d) => d.id === p.diet)!.label)
  const loved = Object.entries(ratings).filter(([, v]) => v >= 4)
  for (const [id] of loved) for (const t of recipeById(id).tags.slice(0, 1)) if (!liked.includes(t)) liked.push(t)
  const disliked = Object.entries(ratings)
    .filter(([, v]) => v <= 2)
    .map(([id]) => recipeById(id).title)

  const cuisineText = liked.length ? liked.slice(0, 2).join(' và ').toLowerCase() : 'nhiều phong cách'
  const goalText = p.goal ? `, hướng tới “${GOAL_LABEL[p.goal].toLowerCase()}”` : ''
  let summary = `Nhà bạn hợp với ${cuisineText}, nấu nhanh trong ${p.maxCookMinutes} phút${goalText}.`
  if (p.allergies.length) summary += ` Savory tránh tuyệt đối ${p.allergies.join(', ').toLowerCase()}`
  if (p.dislikes.length) summary += `${p.allergies.length ? ' và' : ' Savory'} hạn chế ${p.dislikes.join(', ').toLowerCase()}`
  if (p.allergies.length || p.dislikes.length) summary += '.'
  if (traits.length) summary += ` Gần đây bạn góp ý: tránh ${traits.join(', ').toLowerCase()}.`
  return { summary, liked: liked.slice(0, 6), allergies: p.allergies, dislikes: [...p.dislikes, ...disliked, ...traits], ratedCount: Object.keys(ratings).length }
}

/** Fixed demo week (14 meals, 486.500đ) used by the auto demo and the demo account. */
const DEMO_MEALS: Array<[string, number]> = [
  ['ga-chien-sa', 32000],
  ['canh-chua-ca', 38000],
  ['dau-sot-ca', 29000],
  ['thit-kho-trung', 41000],
  ['trung-chien-rau', 35000],
  ['ca-kho-to', 33000],
  ['thit-kho-trung', 36000],
  ['dau-sot-ca', 30000],
  ['ca-kho-to', 39000],
  ['ga-chien-sa', 34000],
  ['pho-bo', 37000],
  ['trung-chien-rau', 31000],
  ['pho-bo', 36000],
  ['canh-chua-ca', 35000],
]

export function buildDemoPlan(p: Profile, ratings: Record<string, number> = {}): WeeklyPlan {
  const meals: PlanMeal[] = DEMO_MEALS.map(([recipeId, cost], i) => {
    const r = recipeById(recipeId)
    return { id: `m${i}`, day: Math.floor(i / 2), slot: i % 2 === 0 ? 'trua' : 'toi', recipeId, cost, kcal: r.kcalPerServing, reason: reasonFor(r, p, ratings) }
  })
  return { ...finalize(p, meals, 2, 'plan_demo'), filteredOutCount: 23 }
}

export const weeklyPlan = buildDemoPlan(defaultProfile, defaultTaste.ratings)
