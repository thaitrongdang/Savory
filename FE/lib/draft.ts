import type { CookTime, CuisineId, DietId, Goal, MealSlot, Profile } from './types'
import { NUTRITION_DEFAULTS, SPICES } from '@/data/mock'
import { datesFromWeekdays, normalizeCookDates, thisWeekFromToday } from './cookDates'

export interface NutritionDraft {
  kcal: string
  protein: string
  carbs: string
  fat: string
}

/** Onboarding form state. Numeric fields are strings so inputs can be fully cleared. */
export interface OnboardingDraft {
  adults: string
  children: string
  goal: Goal | null
  nutrition: NutritionDraft | null
  mealSlots: MealSlot[]
  /** Ngày nấu thật (YYYY-MM-DD), tối đa 7, chọn tự do trong 2 tuần tới */
  cookDates: string[]
  diet: DietId
  cuisines: Partial<Record<CuisineId, string[]>>
  allergies: string[]
  dislikes: string[]
  pantry: string[]
  equipment: string[]
  maxCookMinutes: CookTime
  budget: string
}

export const nutritionDefaults = (g: Goal): NutritionDraft => {
  const d = NUTRITION_DEFAULTS[g]
  return { kcal: String(d.kcal), protein: String(d.protein), carbs: String(d.carbs), fat: String(d.fat) }
}

export const defaultDraft = (): OnboardingDraft => ({
  adults: '2',
  children: '0',
  goal: null,
  nutrition: null,
  mealSlots: ['trua', 'toi'],
  cookDates: thisWeekFromToday(),
  diet: 'binh_thuong',
  cuisines: { viet: [] },
  allergies: [],
  dislikes: [],
  pantry: [...SPICES],
  equipment: ['bep', 'noi_com'],
  maxCookMinutes: 30,
  budget: '600000',
})

const num = (s: string) => (s === '' ? 0 : Number(s))
const numOrNull = (s: string) => (s === '' ? null : Number(s))

export const draftCounts = (d: OnboardingDraft) => {
  const adults = num(d.adults)
  const children = num(d.children)
  const portions = adults + children * 0.5
  const meals = d.mealSlots.length * normalizeCookDates(d.cookDates).length
  return { adults, children, portions, meals, total: adults + children }
}

export function draftFromProfile(p: Profile): OnboardingDraft {
  return {
    adults: String(p.adults),
    children: String(p.children),
    goal: p.goal,
    nutrition: p.nutrition
      ? { kcal: String(p.nutrition.kcal ?? ''), protein: String(p.nutrition.protein ?? ''), carbs: String(p.nutrition.carbs ?? ''), fat: String(p.nutrition.fat ?? '') }
      : null,
    mealSlots: p.mealSlots,
    cookDates: (() => {
      const kept = p.cookDates ? normalizeCookDates(p.cookDates) : datesFromWeekdays(p.cookDays)
      return kept.length ? kept : thisWeekFromToday()
    })(),
    diet: p.diet,
    cuisines: p.cuisines,
    allergies: p.allergies,
    dislikes: p.dislikes,
    pantry: p.pantry,
    equipment: p.equipment,
    maxCookMinutes: p.maxCookMinutes,
    budget: String(p.weeklyBudget),
  }
}

export function profileFromDraft(d: OnboardingDraft, base: { id: string; displayName: string; email: string }): Profile {
  const { adults, children } = draftCounts(d)
  return {
    ...base,
    adults,
    children,
    goal: d.goal,
    nutrition: d.goal && d.nutrition ? { kcal: numOrNull(d.nutrition.kcal), protein: numOrNull(d.nutrition.protein), carbs: numOrNull(d.nutrition.carbs), fat: numOrNull(d.nutrition.fat) } : null,
    mealSlots: d.mealSlots,
    ...(() => {
      const cookDates = normalizeCookDates(d.cookDates)
      return { cookDates, cookDays: cookDates.map((_, i) => i) }
    })(),
    diet: d.diet,
    cuisines: d.cuisines,
    allergies: d.allergies,
    dislikes: d.dislikes,
    pantry: d.pantry,
    equipment: d.equipment,
    maxCookMinutes: d.maxCookMinutes,
    weeklyBudget: num(d.budget),
  }
}

export const MIN_BUDGET = 100000
export function budgetError(budget: string) {
  if (budget === '') return 'Vui lòng nhập ngân sách tuần.'
  if (Number(budget) < MIN_BUDGET) return 'Ngân sách tối thiểu là 100.000đ mỗi tuần.'
  return null
}
