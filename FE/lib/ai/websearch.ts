import { zodTextFormat } from 'openai/helpers/zod';
import type { BilingualRecipe, MealType, Profile } from './types';
import { WebRecipeGeneratedSchema, type WebRecipeGenerated } from './schemas';
import {
  expandDietaryExclusions,
  isRecipeSafeForExclusions,
  normalizeVietnameseText,
  toAsciiSearchKey,
  type ExpandedExclusions,
} from './normalize';
import { matchIngredientNameToCatalog } from './cost';
import { buildRecipeEmbeddingText, embedSingle, getOpenAIClient } from './embed';
import { registerRuntimeRecipe, tryGetAdminClient } from './rag';
import { recipeSlugToUuid } from './uuid';

/**
 * Chuẩn hóa, gán UUID v5 hợp lệ, map nguyên liệu, tính giá ước tính và KIỂM ĐỊNH DỊ ỨNG
 * bằng code đối với công thức AI tìm trên Web. Vi phạm dị ứng -> trả null ngay!
 */
export function normalizeWebRecipeCandidate(
  raw: unknown,
  exclusions: ExpandedExclusions,
): BilingualRecipe | null {
  const parsed = WebRecipeGeneratedSchema.safeParse(raw);
  if (!parsed.success) return null;

  const data: WebRecipeGenerated = parsed.data;
  const allergenSet = new Set<string>(data.allergens.map(normalizeVietnameseText));
  let estTotalVnd = 0;

  const normalizedIngredients = data.ingredients.map((ing) => {
    const matchedCat =
      matchIngredientNameToCatalog(ing.name_vi) ?? matchIngredientNameToCatalog(ing.name_en);
    if (matchedCat) {
      for (const tag of matchedCat.allergen_tags) {
        allergenSet.add(tag);
      }
      const unitCost = matchedCat.default_pack_price_vnd / matchedCat.default_pack_qty;
      estTotalVnd += unitCost * ing.qty * (matchedCat.is_basic_pantry ? 0.35 : 1.0);
    } else {
      estTotalVnd += ing.unit === 'cái' ? ing.qty * 4000 : ing.qty * 60;
    }

    const finalUnit = matchedCat ? matchedCat.base_unit : ing.unit;
    const finalNameVi = matchedCat ? matchedCat.name_vi : ing.name_vi;
    const finalNameEn = matchedCat ? matchedCat.name_en : ing.name_en;

    return {
      ingredient_id: matchedCat?.id,
      name: finalNameVi,
      name_vi: finalNameVi,
      name_en: finalNameEn,
      qty: ing.qty,
      unit: finalUnit,
      unit_vi: finalUnit,
      unit_en: finalUnit === 'cái' ? 'pcs' : finalUnit,
    };
  });

  const slug = `web-${toAsciiSearchKey(data.name_en || data.name_vi)
    .replace(/\s+/g, '-')
    .slice(0, 42)}`;

  const candidate: BilingualRecipe = {
    id: recipeSlugToUuid(slug),
    slug,
    name: data.name_vi,
    name_vi: data.name_vi,
    name_en: data.name_en,
    image_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
    cuisine: data.cuisine,
    cuisine_subregion: data.cuisine_subregion,
    meal_type: data.meal_type,
    diet_tags: data.diet_tags,
    allergens: Array.from(allergenSet),
    equipment: data.equipment,
    cook_time_min: data.cook_time_min,
    base_servings: data.base_servings,
    est_cost_per_serving_vnd: Math.max(
      8000,
      Math.round(estTotalVnd / data.base_servings / 1000) * 1000,
    ),
    ingredients: normalizedIngredients,
    steps: data.steps.map((s, idx) => ({
      n: idx + 1,
      text: s.text_vi,
      text_vi: s.text_vi,
      text_en: s.text_en,
      minutes: s.minutes,
    })),
    macros: data.macros,
    source: 'web',
    source_name: data.source_name,
    source_url: data.source_url.startsWith('http')
      ? data.source_url
      : `https://${data.source_url}`,
  };

  const safety = isRecipeSafeForExclusions(candidate, exclusions);
  if (!safety.safe) {
    return null;
  }

  return candidate;
}

async function persistWebRecipeInBackground(recipe: BilingualRecipe): Promise<void> {
  try {
    const admin = tryGetAdminClient();
    if (!admin) return;
    const embedding = await embedSingle(buildRecipeEmbeddingText(recipe));
    await admin.from('recipes').upsert(
      {
        id: recipe.id,
        name: recipe.name_vi ?? recipe.name,
        name_en: recipe.name_en,
        cuisine: recipe.cuisine,
        cuisine_subregion: recipe.cuisine_subregion,
        meal_type: recipe.meal_type,
        diet_tags: recipe.diet_tags,
        allergens: recipe.allergens,
        equipment: recipe.equipment,
        cook_time_min: recipe.cook_time_min,
        base_servings: recipe.base_servings,
        est_cost_per_serving_vnd: recipe.est_cost_per_serving_vnd,
        steps: recipe.steps.map((s) => ({
          n: s.n,
          text: s.text_vi ?? s.text,
          minutes: s.minutes,
        })),
        steps_en: recipe.steps.map((s) => ({
          n: s.n,
          text: s.text_en ?? s.text,
          minutes: s.minutes,
        })),
        macros: recipe.macros,
        image_url: recipe.image_url,
        source: 'web',
        source_name: recipe.source_name,
        source_url: recipe.source_url,
        embedding,
      },
      { onConflict: 'id' },
    );

    const validLinks = recipe.ingredients
      .filter((ing) => Boolean(ing.ingredient_id))
      .map((ing) => ({
        recipe_id: recipe.id,
        ingredient_id: ing.ingredient_id!,
        qty: ing.qty,
        unit: ing.unit,
      }));
    if (validLinks.length > 0) {
      await admin.from('recipe_ingredients').upsert(validLinks, {
        onConflict: 'recipe_id,ingredient_id',
      });
    }
  } catch {
    // Bỏ qua lỗi lưu nền để không ảnh hưởng luồng phản hồi chính
  }
}

export async function searchWebRecipesForSlot(
  profile: Profile,
  slot: MealType,
  maxCount = 2,
): Promise<BilingualRecipe[]> {
  const client = getOpenAIClient();
  if (!client) return [];

  const exclusions = expandDietaryExclusions(profile.allergies ?? [], profile.dislikes ?? []);
  const capped = Math.min(2, Math.max(1, maxCount));

  const tasks = Array.from({ length: capped }, async (_, idx) => {
    const prompt = [
      `Search the web for a real, practical ${profile.diet !== 'none' ? profile.diet : ''} ${slot} recipe (#${idx + 1}) suitable for home cooking in Vietnam.`,
      `Max cook time: ${profile.cook_time_max_min || 30} minutes.`,
      `Allowed kitchen equipment ONLY: ${(profile.equipment ?? ['stove', 'rice_cooker']).join(', ')}.`,
      profile.allergies?.length
        ? `STRICTLY FORBIDDEN ALLERGENS: ${profile.allergies.join(', ')}.`
        : '',
      profile.dislikes?.length ? `AVOID INGREDIENTS: ${profile.dislikes.join(', ')}.` : '',
      `Convert all ingredient quantities strictly to 'g', 'ml', or 'cái'. Provide both Vietnamese and English names and instructions, plus exact source_name and source_url.`,
    ]
      .filter(Boolean)
      .join(' ');

    const response = await client.responses.parse(
      {
        model: 'gpt-4o-mini',
        input: prompt,
        tools: [{ type: 'web_search_preview' }],
        text: {
          format: zodTextFormat(WebRecipeGeneratedSchema, 'savory_web_recipe'),
        },
      },
      { signal: AbortSignal.timeout(12000) },
    );

    if (!response.output_parsed) return null;
    const normalized = normalizeWebRecipeCandidate(response.output_parsed, exclusions);
    if (normalized) {
      registerRuntimeRecipe(normalized);
      void persistWebRecipeInBackground(normalized);
    }
    return normalized;
  });

  const settled = await Promise.allSettled(tasks);
  const accepted: BilingualRecipe[] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value) {
      accepted.push(res.value);
    }
  }
  return accepted;
}
