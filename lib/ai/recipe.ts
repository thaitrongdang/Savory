import type { BilingualRecipe, Locale, Recipe } from './types';
import { findRecipeInMemory, tryGetAdminClient } from './rag';
import { isValidUuid } from './uuid';

/**
 * Làm tròn định lượng nguyên liệu tự nhiên như đầu bếp khi nhân chia khẩu phần
 * (kể cả khẩu phần lẻ 1.5, 2.5 khi gia đình có trẻ em), không bao giờ sinh số lẻ vô hạn.
 */
export function scaleIngredientQuantity(qty: number, unit: string, factor: number): number {
  if (Math.abs(factor - 1) < 1e-6) return qty;
  const raw = qty * factor;

  if (unit === 'cái' || unit === 'pcs') {
    return Math.max(0.5, Math.round(raw * 2) / 2);
  }
  if (raw < 15) {
    return Math.max(1, Math.round(raw));
  }
  if (raw < 100) {
    return Math.max(5, Math.round(raw / 5) * 5);
  }
  return Math.max(10, Math.round(raw / 10) * 10);
}

export function localizeAndScaleRecipe(
  recipe: BilingualRecipe,
  servings: number,
  locale: Locale = 'vi',
): BilingualRecipe {
  const baseServings = recipe.base_servings || 2;
  const targetServings = Math.max(0.5, servings || baseServings);
  const factor = targetServings / baseServings;

  const nameVi = recipe.name_vi ?? recipe.name;
  const nameEn = recipe.name_en ?? recipe.name;

  const ingredients = recipe.ingredients.map((ing) => {
    const baseUnit = ing.unit_vi ?? ing.unit;
    const scaledQty = scaleIngredientQuantity(ing.qty, baseUnit, factor);
    const ingVi = ing.name_vi ?? ing.name;
    const ingEn = ing.name_en ?? ing.name;
    const unitEn = ing.unit_en ?? (baseUnit === 'cái' ? 'pcs' : baseUnit);

    return {
      ...ing,
      name: locale === 'en' ? ingEn : ingVi,
      name_vi: ingVi,
      name_en: ingEn,
      qty: scaledQty,
      unit: locale === 'en' ? unitEn : baseUnit,
      unit_vi: baseUnit,
      unit_en: unitEn,
    };
  });

  const steps = recipe.steps.map((step) => {
    const textVi = step.text_vi ?? step.text;
    const textEn = step.text_en ?? step.text;
    return {
      ...step,
      text: locale === 'en' ? textEn : textVi,
      text_vi: textVi,
      text_en: textEn,
    };
  });

  return {
    ...recipe,
    name: locale === 'en' ? nameEn : nameVi,
    name_vi: nameVi,
    name_en: nameEn,
    // QUAN TRỌNG: Giữ nguyên base_servings gốc để khớp logic probe của app/api/recipes/[id]/route.ts!
    base_servings: baseServings,
    ingredients,
    steps,
    // Macros luôn giữ chuẩn trên mỗi khẩu phần (per serving)
    macros: { ...recipe.macros },
    source_name:
      recipe.source_name ??
      (locale === 'en' ? 'Savory Standardized Kitchen' : 'Savory Bếp Chuẩn Hóa'),
    source_url: recipe.source_url ?? 'https://cookpad.com/vn',
  };
}

/**
 * Hàm chuẩn Contract mục 6.4 PROJECT.md:
 * Lấy chi tiết công thức đã scale nguyên liệu theo `servings` và chuyển ngữ theo `locale`.
 * Khi không tìm thấy công thức, throw Error('RECIPE_NOT_FOUND') để route `/api/recipes/[id]` trả HTTP 404!
 */
export async function getRecipe(
  recipeId: string,
  servings = 2,
  locale: Locale = 'vi',
): Promise<BilingualRecipe> {
  const fromMemory = findRecipeInMemory(recipeId);
  if (fromMemory) {
    return localizeAndScaleRecipe(fromMemory, servings, locale);
  }

  const admin = tryGetAdminClient();
  if (admin && isValidUuid(recipeId)) {
    const { data, error } = await admin
      .from('recipes')
      .select(
        'id, name, cuisine, meal_types, diet_tags, allergens, prep_min, cook_min, base_servings, steps, macros_per_serving, image_url, source, source_url, recipe_ingredients(ingredient_id, qty, unit, note, ingredients(name))',
      )
      .eq('id', recipeId)
      .maybeSingle();

    if (!error && data) {
      // Thử lấy thêm cột mở rộng song ngữ nếu 003_ai_rag.sql đã chạy
      const { data: ext } = await admin
        .from('recipes')
        .select('name_en, cuisine_subregion, est_cost_per_serving_vnd, steps_en')
        .eq('id', recipeId)
        .maybeSingle();

      const stepsVi = Array.isArray(data.steps)
        ? (data.steps as { n: number; text: string; minutes?: number }[])
        : [];
      const stepsEn = Array.isArray(ext?.steps_en)
        ? (ext.steps_en as { n: number; text: string; minutes?: number }[])
        : [];
      const rawRIs = Array.isArray(data.recipe_ingredients) ? data.recipe_ingredients : [];
      const totalMin = Number(data.prep_min ?? 5) + Number(data.cook_min ?? 15);

      const dbRecipe: BilingualRecipe = {
        id: String(data.id),
        name: String(data.name),
        name_vi: String(data.name),
        name_en: String(ext?.name_en ?? data.name),
        cuisine: data.cuisine ? String(data.cuisine) : undefined,
        cuisine_subregion: ext?.cuisine_subregion ? String(ext.cuisine_subregion) : undefined,
        meal_type: Array.isArray(data.meal_types) ? data.meal_types : undefined,
        diet_tags: Array.isArray(data.diet_tags) ? data.diet_tags : [],
        allergens: Array.isArray(data.allergens) ? data.allergens : [],
        equipment: [],
        cook_time_min: totalMin > 0 ? totalMin : 20,
        base_servings: Number(data.base_servings ?? 2),
        est_cost_per_serving_vnd: Number(ext?.est_cost_per_serving_vnd ?? 20000),
        ingredients: rawRIs.map((ri: Record<string, unknown>) => {
          const joined = ri.ingredients as Record<string, unknown> | null;
          const nVi = joined?.name ? String(joined.name) : String(ri.ingredient_id ?? '');
          const nEn = ri.note ? String(ri.note) : nVi;
          return {
            ingredient_id: ri.ingredient_id ? String(ri.ingredient_id) : undefined,
            name: nVi,
            name_vi: nVi,
            name_en: nEn,
            qty: Number(ri.qty ?? 100),
            unit: String(ri.unit ?? 'g'),
          };
        }),
        steps: stepsVi.map((s, idx) => ({
          n: s.n ?? idx + 1,
          text: s.text,
          text_vi: s.text,
          text_en: stepsEn[idx]?.text ?? s.text,
          minutes: s.minutes,
        })),
        macros: (data.macros_per_serving as Recipe['macros']) ?? {
          kcal: 450,
          protein_g: 25,
          carb_g: 45,
          fat_g: 15,
        },
        image_url: data.image_url ? String(data.image_url) : undefined,
        source: data.source === 'web' ? 'web' : 'seed',
        source_name: undefined,
        source_url: data.source_url ? String(data.source_url) : undefined,
      };

      return localizeAndScaleRecipe(dbRecipe, servings, locale);
    }
  }

  throw new Error('RECIPE_NOT_FOUND');
}
