import type {
  ApiError,
  Cart,
  CartItem,
  Day,
  MacroTargets,
  MealType,
  PlanMeal,
  Profile,
  Recipe,
  Store,
  TasteProfile,
  Wallet,
  WeeklyPlan,
} from '@/lib/contract';

export type {
  ApiError,
  Cart,
  CartItem,
  Day,
  MacroTargets,
  MealType,
  PlanMeal,
  Profile,
  Recipe,
  Store,
  TasteProfile,
  Wallet,
  WeeklyPlan,
};

export type Locale = 'vi' | 'en';

export type BaseUnit = 'g' | 'ml' | 'cái';

/**
 * 15 mã nhóm sản phẩm chính xác trong bảng `store_prices` (`002_store_prices.sql` của Dũng).
 */
export type StorePriceCategory =
  | 'thit_heo'
  | 'thit_bo'
  | 'ga_vit'
  | 'ca'
  | 'hai_san'
  | 'trung'
  | 'dau_hu'
  | 'rau_la'
  | 'cu_qua'
  | 'gao_ngu_coc'
  | 'bun_mi_pho'
  | 'dau_an'
  | 'gia_vi'
  | 'sua_bo'
  | 'che_bien';

export type ProfileWithLocale = Profile & {
  locale?: Locale;
};

export type BilingualPlanMeal = PlanMeal & {
  recipe_name_vi?: string;
  recipe_name_en?: string;
  reason_vi?: string;
  reason_en?: string;
};

export type BilingualWeeklyPlan = Omit<WeeklyPlan, 'meals'> & {
  meals: BilingualPlanMeal[];
  summary_vi?: string;
  summary_en?: string;
  utilization_pct?: number;
};

export type BilingualRecipeIngredient = {
  ingredient_id?: string;
  name: string;
  name_vi?: string;
  name_en?: string;
  qty: number;
  unit: string;
  unit_vi?: string;
  unit_en?: string;
};

export type BilingualRecipeStep = {
  n: number;
  text: string;
  text_vi?: string;
  text_en?: string;
  minutes?: number;
};

export type BilingualRecipe = Omit<Recipe, 'ingredients' | 'steps'> & {
  slug?: string;
  name_vi?: string;
  name_en?: string;
  cuisine?: string;
  cuisine_subregion?: string;
  meal_type?: MealType[];
  diet_tags?: string[];
  allergens?: string[];
  equipment?: string[];
  est_cost_per_serving_vnd?: number;
  ingredients: BilingualRecipeIngredient[];
  steps: BilingualRecipeStep[];
};

export type BilingualTasteProfile = TasteProfile & {
  summary_vi?: string;
  summary_en?: string;
  liked_tags_vi?: string[];
  liked_tags_en?: string[];
  disliked_tags_vi?: string[];
  disliked_tags_en?: string[];
};

export type DietaryChip = {
  id: string;
  canonical_vi: string;
  label: {
    vi: string;
    en: string;
  };
  icon: string;
};

export type IngredientSuggestion = {
  id: string;
  slug: string;
  name: string;
  name_vi: string;
  name_en: string;
  category: StorePriceCategory;
  base_unit: BaseUnit;
};
