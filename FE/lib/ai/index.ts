// ============================================================================
// Savory AI Module — Public Contract Barrel (Phần việc của Đăng)
// Khớp 100% với app/api/_lib/ai.ts của Dũng + Song ngữ VI/EN + Giá thật Co.op & GO!
// ============================================================================

export type {
  Locale,
  StorePriceCategory,
  ProfileWithLocale,
  BilingualPlanMeal,
  BilingualWeeklyPlan,
  BilingualRecipe,
  BilingualTasteProfile,
  DietaryChip,
  IngredientSuggestion,
} from './types';

// 1. Sáu hàm bắt buộc theo Contract mục 6.4 PROJECT.md
export { generateWeeklyPlan, swapMeal, type GeneratePlanOptions, type PlanProgressEvent, type PlanStepId } from './plan';
export { getRecipe, localizeAndScaleRecipe, scaleIngredientQuantity } from './recipe';
export {
  updateTasteProfile,
  getTasteProfile,
  recordRatingInMemory,
  classifyLowRatingIntent,
  loadUserTasteState,
} from './taste';
export { ensureDietaryTermsCompiled } from './dietary-compiler';
export {
  estimateIngredientCost,
  buildCartFromPlan,
  consolidateWeeklyBasket,
  matchIngredientNameToCatalog,
  STORE_DISPLAY_NAMES,
} from './cost';

// 2. Bộ danh mục Chip cố định + Search Bar Autocomplete Song Ngữ cho Khoa (Onboarding)
export {
  PRESET_ALLERGENS,
  PRESET_DISLIKES,
  INGREDIENT_CATALOG,
  searchIngredients,
  getCatalogIngredient,
} from './dietary-catalog';

// 3. Tiện ích Chuẩn hóa Đa ngữ, UUID cố định & Kiểm tra An toàn Dị ứng
export {
  normalizeVietnameseText,
  toAsciiSearchKey,
  expandDietaryExclusions,
  isRecipeSafeForExclusions,
} from './normalize';
export { isValidUuid, deterministicUuid, recipeSlugToUuid, ingredientSlugToUuid } from './uuid';

// 4. Kho công thức chuẩn & RAG / Web Search helpers
export { SEED_RECIPES, getSeedRecipe } from './seed-corpus';
export { filterCandidateRecipes, retrieveCandidatesForSlot } from './rag';
export { searchWebRecipesForSlot, normalizeWebRecipeCandidate } from './websearch';
export { embedSingle, embedTexts, buildRecipeEmbeddingText, l2Normalize } from './embed';
