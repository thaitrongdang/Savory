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
  getOpenAIClient,
} from './embed';

const RUNTIME_WEB_RECIPES = new Map<string, BilingualRecipe>();
const LOCAL_EMBEDDING_CACHE = new Map<string, number[]>();

/** Ánh xạ 11 phân vùng chuẩn trên UI về 3 nhóm ẩm thực gốc để lọc chính xác từng nhánh. */
const SUBREGION_TO_CUISINE = new Map<string, string>([
  ['miền bắc', 'viet_nam'],
  ['miền trung', 'viet_nam'],
  ['miền nam', 'viet_nam'],
  ['hàn quốc', 'a_dong'],
  ['nhật bản', 'a_dong'],
  ['thái lan', 'a_dong'],
  ['trung hoa', 'a_dong'],
  ['mì ý', 'au_my'],
  ['áp chảo', 'au_my'],
  ['salad', 'au_my'],
  ['sandwich', 'au_my'],
]);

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
  relaxCuisine?: boolean;
  relaxSubregion?: boolean;
  blockedRecipeIds?: Set<string>;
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
  const blockedIds = options?.blockedRecipeIds;

  // Chuẩn bị tập lọc Phong cách ẩm thực (`cuisines`) & Vùng miền/Cách chế biến (`cuisine_subregions`)
  const selectedSubregionsByCuisine = new Map<string, Set<string>>();
  const rawSubs = (profile.cuisine_subregions ?? []).map(normalizeVietnameseText).filter(Boolean);
  for (const sub of rawSubs) {
    const parent = SUBREGION_TO_CUISINE.get(sub);
    if (parent) {
      if (!selectedSubregionsByCuisine.has(parent)) {
        selectedSubregionsByCuisine.set(parent, new Set());
      }
      selectedSubregionsByCuisine.get(parent)!.add(sub);
    }
  }

  const explicitCuisines = (profile.cuisines ?? []).filter(Boolean);
  const allowedCuisines =
    !options?.relaxCuisine && (explicitCuisines.length > 0 || selectedSubregionsByCuisine.size > 0)
      ? new Set([
          ...explicitCuisines,
          ...selectedSubregionsByCuisine.keys(),
        ])
      : null;

  return recipes.filter((recipe) => {
    if (blockedIds && blockedIds.has(recipe.id)) {
      return false;
    }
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
    if (allowedCuisines) {
      if (!recipe.cuisine || !allowedCuisines.has(recipe.cuisine)) {
        return false;
      }
      if (!options?.relaxSubregion && selectedSubregionsByCuisine.has(recipe.cuisine)) {
        const subNorm = recipe.cuisine_subregion
          ? normalizeVietnameseText(recipe.cuisine_subregion)
          : '';
        if (!selectedSubregionsByCuisine.get(recipe.cuisine)!.has(subNorm)) {
          return false;
        }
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
    dbSimilarityById?: Map<string, number>;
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
    const dbSim = options?.dbSimilarityById?.get(recipe.id);
    let score = dbSim !== undefined ? dbSim * 0.45 : cosineSimilarity(queryVec, recVec) * 0.4;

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
      score += Math.min(0.32, pantryMatches * 0.1);
    }

    if (preferredCuisines.size > 0 && recipe.cuisine && preferredCuisines.has(recipe.cuisine)) {
      score += 0.75;
    }
    if (
      preferredSubregions.size > 0 &&
      recipe.cuisine_subregion &&
      preferredSubregions.has(normalizeVietnameseText(recipe.cuisine_subregion))
    ) {
      score += 0.85;
    }

    if (options?.tasteEmbedding) {
      score += cosineSimilarity(recVec, options.tasteEmbedding) * 0.25;
    }
    const haystack = normalizeVietnameseText(
      `${recipe.name_vi ?? recipe.name} ${recipe.name_en ?? ''} ${(recipe.diet_tags ?? []).join(' ')} ${recipe.cuisine_subregion ?? ''}`,
    );
    for (const lt of likedTags) {
      if (lt && haystack.includes(lt)) score += 0.14;
    }
    for (const dt of dislikedTags) {
      if (dt && haystack.includes(dt)) score -= 0.26;
    }
    // Cooldown nhẹ cho món chỉ góp ý nêm nếm ("mặn quá", "chua quá") mà không bị loại hẳn
    if (options?.penalizedRecipeIds?.has(recipe.id)) {
      score -= 0.25;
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
  return scored.slice(0, options?.limit ?? 60);
}

export async function retrieveCandidatesForSlot(
  profile: Profile,
  slot: MealType,
  options?: {
    tasteProfile?: BilingualTasteProfile | null;
    tasteEmbedding?: number[] | null;
    blockedRecipeIds?: Set<string>;
    penalizedRecipeIds?: Set<string>;
    limit?: number;
  },
): Promise<RankedCandidate[]> {
  const limit = options?.limit ?? 60;
  const queryText = buildSemanticQueryForProfile(profile, slot, options?.tasteProfile);
  const exclusions = expandDietaryExclusions(profile.allergies ?? [], profile.dislikes ?? []);
  const admin = tryGetAdminClient();
  const dbSimilarityById = new Map<string, number>();

  // 1. Lấy điểm tương đồng ngữ nghĩa vector 1536 chiều thật từ Supabase `match_recipes` (nếu có kết nối)
  if (admin && getOpenAIClient()) {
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
        match_count: 160,
      });

      if (!error && Array.isArray(data)) {
        for (const row of data as Record<string, unknown>[]) {
          if (row.id && typeof row.similarity === 'number') {
            dbSimilarityById.set(String(row.id), row.similarity);
          }
        }
      }
    } catch {
      // Fallback êm xuống kho vector nội bộ nếu mạng hoặc RPC bận
    }
  }

  // 2. Lọc cứng phân tầng nghiêm ngặt trên toàn bộ kho món:
  //    TUYỆT ĐỐI KHÔNG BAO GIỜ nới lỏng `allergies`, `dislikes`, `blockedRecipeIds` hay `diet`!
  const allRecipes = getAllAvailableRecipes();
  const minSubregionPool = slot === 'breakfast' ? 3 : 6;

  let pool = filterCandidateRecipes(allRecipes, profile, slot, {
    blockedRecipeIds: options?.blockedRecipeIds,
  });

  if (pool.length < minSubregionPool && profile.cuisine_subregions?.length) {
    pool = filterCandidateRecipes(allRecipes, profile, slot, {
      blockedRecipeIds: options?.blockedRecipeIds,
      relaxSubregion: true,
    });
  }

  if (pool.length < 4 && (profile.cuisines?.length || profile.cuisine_subregions?.length)) {
    pool = filterCandidateRecipes(allRecipes, profile, slot, {
      blockedRecipeIds: options?.blockedRecipeIds,
      relaxSubregion: true,
      relaxCuisine: true,
    });
  }

  if (pool.length < 4) {
    pool = filterCandidateRecipes(allRecipes, profile, slot, {
      blockedRecipeIds: options?.blockedRecipeIds,
      relaxSubregion: true,
      relaxCuisine: true,
      relaxCookTime: true,
    });
  }

  return rankRecipesInMemory(pool, queryText, profile, {
    ...options,
    dbSimilarityById: dbSimilarityById.size > 0 ? dbSimilarityById : undefined,
    limit,
  });
}
