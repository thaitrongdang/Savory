import type { CookTime, CuisineId, DietId, Goal, MealSlot, PlanMeal, Profile, WeeklyPlan } from '@/lib/types'
import { portionsOf } from '@/lib/planner'
import type { ApiPlanMeal, ApiProfile, ApiWeeklyPlan } from './contracts'

const DIET_TO_API: Record<DietId, ApiProfile['diet']> = {
  binh_thuong: 'none',
  eat_clean: 'eat_clean',
  giau_dam: 'high_protein',
  an_chay: 'vegetarian',
  thuan_chay: 'vegan',
  keto: 'keto',
  low_carb: 'low_carb',
  dia_trung_hai: 'mediterranean',
  it_duong: 'low_sugar',
}

const API_TO_DIET: Record<ApiProfile['diet'], DietId> = {
  none: 'binh_thuong',
  eat_clean: 'eat_clean',
  high_protein: 'giau_dam',
  vegetarian: 'an_chay',
  vegan: 'thuan_chay',
  keto: 'keto',
  low_carb: 'low_carb',
  mediterranean: 'dia_trung_hai',
  low_sugar: 'it_duong',
}

const GOAL_TO_API: Record<Goal, ApiProfile['goal']> = {
  can_bang: 'maintain',
  giam_can: 'lose',
  tang_co: 'gain',
}

const API_TO_GOAL: Record<ApiProfile['goal'], Goal> = {
  maintain: 'can_bang',
  lose: 'giam_can',
  gain: 'tang_co',
}

const SLOT_TO_API: Record<MealSlot, ApiPlanMeal['meal']> = {
  sang: 'breakfast',
  trua: 'lunch',
  toi: 'dinner',
}

const API_TO_SLOT: Record<ApiPlanMeal['meal'], MealSlot> = {
  breakfast: 'sang',
  lunch: 'trua',
  dinner: 'toi',
}

const CUISINE_TO_API: Record<CuisineId, string> = {
  viet: 'viet_nam',
  a_dong: 'a_dong',
  au_my: 'au_my',
}

const EQUIP_TO_API: Record<string, string> = {
  bep: 'stove',
  noi_com: 'rice_cooker',
  noi_chien: 'air_fryer',
  chao: 'nonstick_pan',
  vi_song: 'microwave',
  lo_nuong: 'oven',
  may_xay: 'blender',
  noi_ap_suat: 'pressure_cooker',
  noi_dien: 'electric_pot',
  noi_hap: 'steamer',
}

const API_TO_EQUIP: Record<string, string> = Object.fromEntries(
  Object.entries(EQUIP_TO_API).map(([k, v]) => [v, k]),
)

export function toApiProfile(p: Profile): ApiProfile {
  const cuisines = Object.keys(p.cuisines) as CuisineId[]
  const subregions = cuisines.flatMap((c) => p.cuisines[c] ?? [])
  return {
    household_size: portionsOf(p),
    adults: p.adults,
    kids: p.children,
    diet: DIET_TO_API[p.diet] ?? 'none',
    cuisines: cuisines.map((c) => CUISINE_TO_API[c] ?? c),
    cuisine_subregions: subregions,
    allergies: p.allergies,
    dislikes: p.dislikes,
    pantry_items: p.pantry,
    meals: p.mealSlots.map((s) => SLOT_TO_API[s]),
    days: p.cookDays.map((d) => (d + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7),
    equipment: p.equipment.map((e) => EQUIP_TO_API[e] ?? e),
    cook_time_max_min: p.maxCookMinutes,
    weekly_budget_vnd: p.weeklyBudget,
    goal: p.goal ? GOAL_TO_API[p.goal] : 'maintain',
    keep_goal_simple: p.nutrition === null,
    macro_targets: p.nutrition
      ? {
          kcal_per_day: p.nutrition.kcal ?? 1900,
          protein_g: p.nutrition.protein ?? 95,
          carb_g: p.nutrition.carbs ?? 210,
          fat_g: p.nutrition.fat ?? 60,
        }
      : null,
  }
}

export function fromApiProfile(api: ApiProfile, base: Pick<Profile, 'id' | 'displayName' | 'email'>): Profile {
  const cookTime: CookTime = api.cook_time_max_min <= 15 ? 15 : api.cook_time_max_min <= 30 ? 30 : 60
  const cuisines: Partial<Record<CuisineId, string[]>> = {}
  for (const c of api.cuisines ?? ['viet_nam']) {
    const id: CuisineId = c === 'a_dong' ? 'a_dong' : c === 'au_my' ? 'au_my' : 'viet'
    cuisines[id] = api.cuisine_subregions ?? []
  }
  return {
    ...base,
    adults: api.adults ?? Math.max(1, Math.round(api.household_size)),
    children: api.kids ?? 0,
    goal: api.keep_goal_simple ? null : API_TO_GOAL[api.goal] ?? 'can_bang',
    nutrition: api.macro_targets
      ? {
          kcal: api.macro_targets.kcal_per_day,
          protein: api.macro_targets.protein_g,
          carbs: api.macro_targets.carb_g,
          fat: api.macro_targets.fat_g,
        }
      : null,
    mealSlots: (api.meals ?? ['lunch', 'dinner']).map((m) => API_TO_SLOT[m]),
    cookDays: (api.days ?? [1, 2, 3, 4, 5, 6, 7]).map((d) => Math.max(0, Math.min(6, d - 1))),
    diet: API_TO_DIET[api.diet] ?? 'binh_thuong',
    cuisines,
    allergies: api.allergies ?? [],
    dislikes: api.dislikes ?? [],
    pantry: api.pantry_items ?? [],
    equipment: (api.equipment ?? []).map((e) => API_TO_EQUIP[e] ?? e),
    maxCookMinutes: cookTime,
    weeklyBudget: api.weekly_budget_vnd,
  }
}

export function toApiWeeklyPlan(plan: WeeklyPlan, recipeNameOf: (id: string) => string): ApiWeeklyPlan {
  return {
    plan_id: plan.id,
    week_start: '2026-11-30',
    budget_vnd: plan.budget,
    est_cost_vnd: plan.totalCost,
    summary: plan.summary,
    meals: plan.meals.map((m) => ({
      day: (m.day + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7,
      meal: SLOT_TO_API[m.slot],
      recipe_id: m.recipeId,
      recipe_name: recipeNameOf(m.recipeId),
      servings: plan.portionsPerMeal,
      est_cost_vnd: m.cost,
      kcal_per_serving: m.kcal,
      reason: m.reason,
    })),
  }
}

export function fromApiWeeklyPlan(api: ApiWeeklyPlan, fallbackPortions = 2): WeeklyPlan {
  const meals: PlanMeal[] = api.meals.map((m) => {
    const day = Math.max(0, Math.min(6, m.day - 1))
    const slot = API_TO_SLOT[m.meal]
    return {
      id: `d${day}-${slot}`,
      day,
      slot,
      recipeId: m.recipe_id,
      cost: m.est_cost_vnd,
      kcal: m.kcal_per_serving,
      reason: m.reason,
      tried: [m.recipe_id],
    }
  })
  return {
    id: api.plan_id,
    weekLabel: 'Tuần 30/11 – 06/12',
    dayNumbers: [30, 1, 2, 3, 4, 5, 6],
    budget: api.budget_vnd,
    totalCost: api.est_cost_vnd,
    savings: Math.max(0, api.budget_vnd - api.est_cost_vnd),
    filteredOutCount: 0,
    portionsPerMeal: api.meals[0]?.servings ?? fallbackPortions,
    summary: api.summary,
    meals,
  }
}
