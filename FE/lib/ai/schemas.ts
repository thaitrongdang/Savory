import { z } from 'zod';

export const BaseUnitSchema = z.enum(['g', 'ml', 'cái']);

export const MealSlotSchema = z.enum(['breakfast', 'lunch', 'dinner']);

export const RecipeIngredientSchema = z.object({
  ingredient_id: z.string().uuid().optional(),
  name: z.string().min(1),
  name_vi: z.string().min(1).optional(),
  name_en: z.string().min(1).optional(),
  qty: z.number().positive(),
  unit: BaseUnitSchema,
  unit_vi: z.string().optional(),
  unit_en: z.string().optional(),
});

export const RecipeStepSchema = z.object({
  n: z.number().int().positive(),
  text: z.string().min(3),
  text_vi: z.string().min(3).optional(),
  text_en: z.string().min(3).optional(),
  minutes: z.number().nonnegative().optional(),
});

export const RecipeMacrosSchema = z.object({
  kcal: z.number().positive(),
  protein_g: z.number().nonnegative(),
  carb_g: z.number().nonnegative(),
  fat_g: z.number().nonnegative(),
});

export const BilingualRecipeSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(2).optional(),
  name: z.string().min(2),
  name_vi: z.string().min(2).optional(),
  name_en: z.string().min(2),
  image_url: z.string().regex(/^(\/|https?:\/\/)/).optional(),
  cuisine: z.string().min(2).optional(),
  cuisine_subregion: z.string().optional(),
  meal_type: z.array(MealSlotSchema).min(1),
  diet_tags: z.array(z.string()),
  allergens: z.array(z.string()),
  equipment: z.array(z.string()),
  cook_time_min: z.number().int().positive().max(180),
  base_servings: z.number().positive(),
  est_cost_per_serving_vnd: z.number().int().positive(),
  ingredients: z.array(RecipeIngredientSchema).min(2),
  steps: z.array(RecipeStepSchema).min(2),
  macros: RecipeMacrosSchema,
  source: z.enum(['seed', 'web']),
  source_name: z.string().min(1).optional(),
  source_url: z.string().optional(),
});

/**
 * Schema đầu ra siêu gọn cho OpenAI Structured Outputs (tương thích 100% strict mode của Zod v4):
 * Mọi trường đều required để OpenAI GPU constrained decoding chạy nhanh và không lỗi schema.
 */
export const LLMPlanSelectionSchema = z.object({
  meals: z.array(
    z.object({
      day: z.number().int().min(1).max(7),
      meal: MealSlotSchema,
      recipe_id: z.string().min(1),
      reason_vi: z.string().min(4),
      reason_en: z.string().min(4),
    }),
  ),
  summary_vi: z.string().min(10),
  summary_en: z.string().min(10),
});

export type LLMPlanSelection = z.infer<typeof LLMPlanSelectionSchema>;

export const WebRecipeGeneratedSchema = z.object({
  name_vi: z.string().min(3),
  name_en: z.string().min(3),
  cuisine: z.enum(['viet_nam', 'a_dong', 'au_my']),
  cuisine_subregion: z.string(),
  meal_type: z.array(MealSlotSchema).min(1),
  diet_tags: z.array(z.string()),
  allergens: z.array(z.string()),
  equipment: z.array(z.string()),
  cook_time_min: z.number().int().min(5).max(120),
  base_servings: z.number().int().min(1).max(6),
  macros: RecipeMacrosSchema,
  ingredients: z
    .array(
      z.object({
        name_vi: z.string().min(1),
        name_en: z.string().min(1),
        qty: z.number().positive(),
        unit: BaseUnitSchema,
      }),
    )
    .min(3),
  steps: z
    .array(
      z.object({
        n: z.number().int().positive(),
        text_vi: z.string().min(5),
        text_en: z.string().min(5),
        minutes: z.number().int().min(1).max(90),
      }),
    )
    .min(2),
  source_name: z.string().min(2),
  source_url: z.string().min(5),
});

export type WebRecipeGenerated = z.infer<typeof WebRecipeGeneratedSchema>;

export const TasteSummaryOutputSchema = z.object({
  summary_vi: z.string().min(5),
  summary_en: z.string().min(5),
  liked_tags_vi: z.array(z.string()),
  liked_tags_en: z.array(z.string()),
  disliked_tags_vi: z.array(z.string()),
  disliked_tags_en: z.array(z.string()),
});

export type TasteSummaryOutput = z.infer<typeof TasteSummaryOutputSchema>;
