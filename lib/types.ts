// CONTRACT CHUNG (PROJECT.md mục 6.2). Ai sửa file này phải báo cả nhóm.
// Thay đổi so với PROJECT.md (theo brief 29/11):
//  - Store chỉ còn 'coop' | 'go' (bỏ BHX, WinMart).
//  - CartItem thêm `is_estimate?` (giá ước tính) và `in_pantry?` (đã có ở nhà).
//  - Cart thêm `store_totals?` để màn giỏ hàng so tổng 2 siêu thị.

export type Store = 'coop' | 'go';
export const STORES: Store[] = ['coop', 'go'];

export type MealType = 'breakfast' | 'lunch' | 'dinner';
export type Day = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MacroTargets = {
  kcal_per_day: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
};

export type Profile = {
  household_size: number; // >= 1 (quy đổi adults + kids*0.5, không giới hạn trần)
  adults?: number;
  kids?: number;
  diet: string; // 'none' | 'eat_clean' | 'high_protein' | 'vegetarian' | 'vegan' | 'keto' | 'low_carb' | 'mediterranean' | 'low_sugar'
  cuisines?: string[];
  cuisine_subregions?: string[];
  allergies: string[];
  dislikes: string[];
  pantry_items?: string[];
  meals?: MealType[];
  days?: Day[];
  equipment: string[];
  cook_time_max_min: number; // 15 | 30 | 60
  weekly_budget_vnd: number; // >= 100000
  goal: 'maintain' | 'lose' | 'gain';
  keep_goal_simple?: boolean;
  macro_targets?: MacroTargets | null;
};

export type PlanMeal = {
  day: Day;
  meal: MealType;
  recipe_id: string;
  recipe_name: string;
  servings: number;
  est_cost_vnd: number;
  kcal_per_serving: number;
  reason: string;
};

export type WeeklyPlan = {
  plan_id: string;
  week_start: string; // 'YYYY-MM-DD'
  budget_vnd: number;
  est_cost_vnd: number; // phải <= budget_vnd
  meals: PlanMeal[];
  summary: string;
};

export type Recipe = {
  id: string;
  name: string;
  image_url?: string;
  cook_time_min: number;
  base_servings: number;
  ingredients: { name: string; qty: number; unit: string }[];
  steps: { n: number; text: string; minutes?: number }[];
  macros: { kcal: number; protein_g: number; carb_g: number; fat_g: number }; // mỗi khẩu phần
  source: 'seed' | 'web';
  source_name?: string;
  source_url?: string;
};

export type CartItem = {
  ingredient_id: string;
  name: string;
  need_qty: number;
  need_unit: string; // tổng cần cho cả tuần
  product_name: string;
  pack_qty: number;
  pack_unit: string;
  packs: number;
  unit_price_vnd: number;
  line_total_vnd: number;
  store: Store;
  url?: string;
  is_estimate?: boolean; // true = không tìm thấy sản phẩm, dùng giá ước tính
  in_pantry?: boolean; // trùng với pantry_items trong profile → màn giỏ hàng bỏ tick sẵn
};

export type Cart = {
  plan_id: string;
  store: Store;
  items: CartItem[];
  total_vnd: number;
  store_totals?: Record<Store, number>;
};

export type Wallet = {
  week_start: string;
  budget_vnd: number;
  spent_vnd: number;
  remaining_vnd: number;
  savings_total_vnd: number;
};

export type TasteProfile = {
  summary: string;
  liked_tags: string[];
  disliked_tags: string[];
};

export type ApiError = { error: { code: string; message: string } };
