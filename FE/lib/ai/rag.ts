import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  BilingualRecipe,
  BilingualTasteProfile,
  MealType,
  Profile,
} from './types';
import { SEED_RECIPES, getSeedRecipe } from './seed-corpus';
import { getCatalogIngredient } from './dietary-catalog';
import {
  expandDietaryExclusions,
  isRecipeSafeForExclusions,
  normalizeVietnameseText,
} from './normalize';
import {
  buildRecipeEmbeddingText,
  cosineSimilarity,
  deterministicFallbackEmbedding,
  embedSingle,
} from './embed';

const RUNTIME_WEB_RECIPES = new Map<string, BilingualRecipe>();
const LOCAL_EMBEDDING_CACHE = new Map<string, number[]>();

export function registerRuntimeRecipe(recipe: BilingualRecipe): void {
  RUNTIME_WEB_RECIPES.set(recipe.id, recipe);
  if (recipe.slug) {
    RUNTIME_WEB_RECIPES.set(recipe.slug, recipe);
  }
}

export function getAllAvailableRecipes(): BilingualRecipe[] {
  if (RUNTIME_WEB_RECIPES.size === 0) return SEED_RECIPES;
  const merged = new Map<string, BilingualRecipe>();
  for (const r of SEED_RECIPES) merged.set(r.id, r);
  for (const r of RUNTIME_WEB_RECIPES.values()) merged.set(r.id, r);
  return Array.from(merged.values());
}

export function findRecipeInMemory(idOrSlug: string): BilingualRecipe | undefined {
  return RUNTIME_WEB_RECIPES.get(idOrSlug) ?? getSeedRecipe(idOrSlug);
}

export function tryGetAdminClient(): SupabaseClient | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

export interface FilterOptions {
  relaxDislikes?: boolean;
  relaxCookTime?: boolean;
  relaxDiet?: boolean;
}

/**
 * Lọc cứng công thức an toàn 100% bằng code (Dùng cho cả in-memory RAG VÀ hậu kiểm sau Supabase RPC).
 * QUY TẮC SỐNG CÒN: Không bao giờ nới lỏng allergies (dị ứng)!
 */
export function filterCandidateRecipes(
  recipes: BilingualRecipe[],
  profile: Profile,
  slot: MealType,
  options?: FilterOptions,
): BilingualRecipe[] {
  const exclusions = expandDietaryExclusions(profile.allergies ?? [], profile.dislikes ?? []);
  const allowedEquip =
    profile.equipment && profile.equipment.length > 0 ? new Set(profile.equipment) : null;
  const maxTime = options?.relaxCookTime
    ? Math.max(60, (profile.cook_time_max_min || 30) + 20)
    : profile.cook_time_max_min || 60;
  const diet = options?.relaxDiet ? 'none' : profile.diet || 'none';

  return recipes.filter((recipe) => {
    if (recipe.meal_type && !recipe.meal_type.includes(slot)) {
      return false;
    }
    if (recipe.cook_time_min > maxTime) {
      return false;
    }
    if (allowedEquip && recipe.equipment && recipe.equipment.length > 0) {
      for (const reqEq of recipe.equipment) {
        if (!allowedEquip.has(reqEq)) return false;
      }
    }
    if (diet !== 'none') {
      const tags = recipe.diet_tags ?? [];
      if (diet === 'vegetarian') {
        if (!tags.includes('vegetarian') && !tags.includes('vegan')) return false;
      } else if (diet === 'pescatarian') {
        if (!tags.includes('pescatarian') && !tags.includes('vegetarian') && !tags.includes('vegan')) {
          const hasLandMeat = recipe.ingredients.some((ing) => {
            const cat = ing.ingredient_id ? getCatalogIngredient(ing.ingredient_id) : undefined;
            return (
              cat?.category === 'thit_heo' ||
              cat?.category === 'thit_bo' ||
              cat?.category === 'ga_vit' ||
              cat?.category === 'che_bien'
            );
          });
          if (hasLandMeat) return false;
        }
      } else if (!tags.includes(diet)) {
        return false;
      }
    }

    const safety = isRecipeSafeForExclusions(recipe, exclusions, {
      ignoreDislikes: options?.relaxDislikes,
    });
    return safety.safe;
  });
}

function getLocalRecipeEmbedding(recipe: BilingualRecipe): number[] {
  let vec = LOCAL_EMBEDDING_CACHE.get(recipe.id);
  if (!vec) {
    vec = deterministicFallbackEmbedding(buildRecipeEmbeddingText(recipe));
    LOCAL_EMBEDDING_CACHE.set(recipe.id, vec);
  }
  return vec;
}

export function buildSemanticQueryForProfile(
  profile: Profile,
  slot: MealType,
  taste?: BilingualTasteProfile | null,
): string {
  const parts: string[] = [
    slot,
    profile.diet && profile.diet !== 'none' ? profile.diet : 'balanced home meal',
    profile.goal === 'lose'
      ? 'ít calo gọn nhẹ giảm cân lean healthy'
      : profile.goal === 'gain'
        ? 'giàu đạm tăng cơ năng lượng high protein'
        : 'cân bằng dinh dưỡng cơm nhà ngon miệng',
  ];

  if (profile.cuisines?.length) parts.push(profile.cuisines.join(' '));
  if (profile.cuisine_subregions?.length) parts.push(profile.cuisine_subregions.join(' '));
  if (profile.pantry_items?.length) parts.push(`tận dụng ${profile.pantry_items.join(' ')}`);
  if (taste?.liked_tags?.length) parts.push(`thích ${taste.liked_tags.join(' ')}`);
  if (taste?.summary) parts.push(taste.summary);

  return parts.join(' | ');
}

export interface RankedCandidate {
  recipe: BilingualRecipe;
  score: number;
  pantryMatches: number;
}

export function rankRecipesInMemory(
  candidates: BilingualRecipe[],
  queryText: string,
  profile: Profile,
  options?: {
    tasteProfile?: BilingualTasteProfile | null;
    tasteEmbedding?: number[] | null;
    penalizedRecipeIds?: Set<string>;
    limit?: number;
  },
): RankedCandidate[] {
  const queryVec = deterministicFallbackEmbedding(queryText);
  const pantryNorms = (profile.pantry_items ?? []).map(normalizeVietnameseText).filter(Boolean);
  const preferredCuisines = new Set(profile.cuisines ?? []);
  const preferredSubregions = new Set(
    (profile.cuisine_subregions ?? []).map(normalizeVietnameseText),
  );
  const likedTags = (options?.tasteProfile?.liked_tags ?? []).map(normalizeVietnameseText);
  const dislikedTags = (options?.tasteProfile?.disliked_tags ?? []).map(normalizeVietnameseText);

  const mealCountPerDay = profile.meals?.length || 3;
  const targetKcalPerMeal = profile.macro_targets?.kcal_per_day
    ? profile.macro_targets.kcal_per_day / mealCountPerDay
    : null;

  const scored: RankedCandidate[] = candidates.map((recipe) => {
    const recVec = getLocalRecipeEmbedding(recipe);
    let score = cosineSimilarity(queryVec, recVec) * 0.4;

    let pantryMatches = 0;
    if (pantryNorms.length > 0) {
      for (const ing of recipe.ingredients) {
        const ingVi = normalizeVietnameseText(ing.name_vi ?? ing.name);
        const ingEn = normalizeVietnameseText(ing.name_en ?? '');
        if (
          pantryNorms.some(
            (p) => ingVi.includes(p) || p.includes(ingVi) || (ingEn && p === ingEn),
          )
        ) {
          pantryMatches++;
        }
      }
      score += Math.min(0.36, pantryMatches * 0.12);
    }

    if (preferredCuisines.size > 0 && recipe.cuisine && preferredCuisines.has(recipe.cuisine)) {
      score += 0.22;
    }
    if (
      preferredSubregions.size > 0 &&
      recipe.cuisine_subregion &&
      preferredSubregions.has(normalizeVietnameseText(recipe.cuisine_subregion))
    ) {
      score += 0.16;
    }

    if (options?.tasteEmbedding) {
      score += cosineSimilarity(recVec, options.tasteEmbedding) * 0.25;
    }
    const haystack = normalizeVietnameseText(
      `${recipe.name_vi ?? recipe.name} ${recipe.name_en ?? ''} ${(recipe.diet_tags ?? []).join(' ')} ${recipe.cuisine_subregion ?? ''}`,
    );
    for (const lt of likedTags) {
      if (lt && haystack.includes(lt)) score += 0.12;
    }
    for (const dt of dislikedTags) {
      if (dt && haystack.includes(dt)) score -= 0.28;
    }
    if (options?.penalizedRecipeIds?.has(recipe.id)) {
      score -= 0.65;
    }

    if (targetKcalPerMeal && !profile.keep_goal_simple) {
      const diffRatio = Math.abs(recipe.macros.kcal - targetKcalPerMeal) / targetKcalPerMeal;
      score += Math.max(0, 0.18 * (1 - diffRatio));
    } else if (profile.goal === 'lose') {
      if (recipe.macros.kcal <= 460) score += 0.1;
    } else if (profile.goal === 'gain') {
      if (recipe.macros.protein_g >= 30) score += 0.12;
    }

    return { recipe, score, pantryMatches };
  });

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.recipe.est_cost_per_serving_vnd ?? 0) - (b.recipe.est_cost_per_serving_vnd ?? 0),
  );
  return scored.slice(0, options?.limit ?? 40);
}

export async function retrieveCandidatesForSlot(
  profile: Profile,
  slot: MealType,
  options?: {
    tasteProfile?: BilingualTasteProfile | null;
    tasteEmbedding?: number[] | null;
    penalizedRecipeIds?: Set<string>;
    limit?: number;
  },
): Promise<RankedCandidate[]> {
  const limit = options?.limit ?? 36;
  const queryText = buildSemanticQueryForProfile(profile, slot, options?.tasteProfile);
  const exclusions = expandDietaryExclusions(profile.allergies ?? [], profile.dislikes ?? []);
  const admin = tryGetAdminClient();

  let pool: BilingualRecipe[] = [];

  if (admin) {
    try {
      const queryEmbedding = await embedSingle(queryText);
      const { data, error } = await admin.rpc('match_recipes', {
        query_embedding: queryEmbedding,
        filter_meal_type: slot,
        filter_diet: profile.diet || 'none',
        excluded_allergens: exclusions.flatAllergyTerms,
        excluded_ingredient_norms: exclusions.flatExcludedNorms,
        allowed_equipment:
          profile.equipment && profile.equipment.length > 0 ? profile.equipment : null,
        max_cook_time_min: profile.cook_time_max_min || 60,
        preferred_cuisines: profile.cuisines?.length ? profile.cuisines : null,
        match_count: limit + 15,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        pool = data
          .map((row: Record<string, unknown>) => {
            const mem = findRecipeInMemory(String(row.id));
            if (mem) return mem;
            return null;
          })
          .filter((r): r is BilingualRecipe => r !== null && isRecipeSafeForExclusions(r, exclusions).safe);
      }
    } catch {
      // Fallback êm xuống kho in-memory nếu migration 003 chưa chạy trên DB
    }
  }

  if (pool.length === 0) {
    const allRecipes = getAllAvailableRecipes();
    pool = filterCandidateRecipes(allRecipes, profile, slot);

    if (pool.length < 6) {
      pool = filterCandidateRecipes(allRecipes, profile, slot, { relaxCookTime: true });
    }
    if (pool.length < 6) {
      pool = filterCandidateRecipes(allRecipes, profile, slot, {
        relaxCookTime: true,
        relaxDislikes: true,
      });
    }
  }

  return rankRecipesInMemory(pool, queryText, profile, {
    ...options,
    limit,
  });
}
