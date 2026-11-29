/**
 * Savory AI Plug-in Boundary — aligned 1:1 with `Triển Khai/PROJECT.md` §6.4.
 *
 * Đăng (AI Engineer) replaces the fallback bodies below with:
 *   - Supabase pgvector RAG retrieval (1536-dim `text-embedding-3-small`)
 *   - OpenAI structured JSON meal planner + hard allergy filter + budget guard
 *   - Web search fallback for missing recipes
 *   - Taste profile embedding updater
 *
 * All Next.js API routes in `app/api/**` call ONLY these 6 functions, so
 * plugging in the real RAG AI requires zero UI or route changes.
 */

import { defaultProfile, defaultTaste, recipeById, recipes } from '@/data/mock'
import { generatePlan, swapMeal as swapMealLocal } from '@/lib/planner'
import { fromApiProfile, fromApiWeeklyPlan, toApiWeeklyPlan } from '@/lib/api/mappers'
import type { ApiProfile, ApiRecipe, ApiTasteProfile, ApiWeeklyPlan } from '@/lib/api/contracts'

const recipeNameOf = (id: string) => recipeById(id).title

export async function generateWeeklyPlan(
  userId: string,
  profile: ApiProfile,
  budgetVnd: number,
): Promise<ApiWeeklyPlan> {
  // TODO(Đăng): Replace with pgvector RAG + OpenAI JSON mode planner using `userId`, `profile`, `budgetVnd`.
  const feProfile = fromApiProfile(
    { ...profile, weekly_budget_vnd: budgetVnd || profile.weekly_budget_vnd },
    { id: userId, displayName: 'Gia đình Savory', email: 'demo@savory.vn' },
  )
  const plan = generatePlan(feProfile, defaultTaste.ratings)
  return toApiWeeklyPlan(plan, recipeNameOf)
}

export async function swapMeal(
  plan: ApiWeeklyPlan,
  day: number,
  meal: string,
  profile: ApiProfile,
): Promise<ApiWeeklyPlan> {
  // TODO(Đăng): Replace with RAG candidate swap keeping `est_cost_vnd <= budget_vnd`.
  const feProfile = fromApiProfile(profile, { id: 'demo', displayName: 'Gia đình Savory', email: 'demo@savory.vn' })
  const fePlan = fromApiWeeklyPlan(plan, feProfile.adults)
  const slot = meal === 'breakfast' ? 'sang' : meal === 'lunch' ? 'trua' : 'toi'
  const mealId = `d${Math.max(0, Math.min(6, day - 1))}-${slot}`
  const swapped = swapMealLocal(fePlan, mealId, feProfile, defaultTaste.ratings)
  return toApiWeeklyPlan(swapped ?? fePlan, recipeNameOf)
}

export async function getRecipe(recipeId: string, servings: number): Promise<ApiRecipe> {
  // TODO(Đăng): Query Supabase `recipes` + `recipe_ingredients` and scale by `servings / base_servings`.
  const r = recipes.find((x) => x.id === recipeId) ?? recipeById(recipeId)
  const factor = Math.max(1, servings || r.baseServings) / Math.max(1, r.baseServings)
  return {
    id: r.id,
    name: r.title,
    image_url: r.image,
    cook_time_min: r.cookMinutes,
    base_servings: r.baseServings,
    ingredients: r.ingredients.map((ing) => ({
      name: ing.name,
      qty: Math.round(ing.amount * factor * 10) / 10,
      unit: ing.unit,
    })),
    steps: r.steps.map((s, idx) => ({ n: idx + 1, text: s.text, minutes: s.minutes })),
    macros: {
      kcal: r.kcalPerServing,
      protein_g: r.proteinG,
      carb_g: r.carbsG,
      fat_g: r.fatG,
    },
    source: r.source === 'web' ? 'web' : 'seed',
    source_name: r.sourceName,
    source_url: r.sourceUrl,
  }
}

export async function updateTasteProfile(_userId: string): Promise<void> {
  // TODO(Đăng): Recompute `taste_profiles` summary + liked/disliked tags + embedding from `ratings`.
}

export async function getTasteProfile(_userId: string): Promise<ApiTasteProfile> {
  // TODO(Đăng): Read `taste_profiles` row from Supabase for `userId`.
  return {
    summary: 'Ưa món Việt nấu nhanh bằng nồi chiên không dầu, vị thanh ít dầu mỡ, kiêng tuyệt đối tôm và đậu phộng.',
    liked_tags: ['Món Việt', 'Nồi chiên không dầu', 'Nhanh dưới 30 phút'],
    disliked_tags: ['Quá nhiều dầu mỡ', 'Tôm', 'Đậu phộng'],
  }
}

export async function estimateIngredientCost(
  _ingredientId: string,
  qty: number,
  _unit: string,
  _store?: string,
): Promise<number> {
  // TODO(Đăng): Map normalized ingredient to `ingredient_prices` table.
  return Math.max(5000, Math.round(qty * 50))
}

export const defaultApiProfileFallback: ApiProfile = {
  household_size: defaultProfile.adults + defaultProfile.children * 0.5,
  adults: defaultProfile.adults,
  kids: defaultProfile.children,
  diet: 'none',
  cuisines: ['viet_nam'],
  cuisine_subregions: ['Miền Nam'],
  allergies: defaultProfile.allergies,
  dislikes: defaultProfile.dislikes,
  pantry_items: defaultProfile.pantry,
  meals: ['lunch', 'dinner'],
  days: [1, 2, 3, 4, 5, 6, 7],
  equipment: ['stove', 'rice_cooker', 'air_fryer', 'nonstick_pan'],
  cook_time_max_min: defaultProfile.maxCookMinutes,
  weekly_budget_vnd: defaultProfile.weeklyBudget,
  goal: 'maintain',
  keep_goal_simple: true,
  macro_targets: null,
}
