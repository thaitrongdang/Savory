/**
 * Shared Backend & RAG AI API contracts — aligned 1:1 with `Triển Khai/PROJECT.md` §6.2 & §6.3.
 * Khoa (FE), Đăng (AI RAG), and Dũng (BE/Supabase/SePay) share these exact snake_case wire shapes.
 */

export type ApiMacroTargets = {
  kcal_per_day: number
  protein_g: number
  carb_g: number
  fat_g: number
}

export type ApiProfile = {
  household_size: number
  adults?: number
  kids?: number
  diet:
    | 'none'
    | 'eat_clean'
    | 'high_protein'
    | 'vegetarian'
    | 'vegan'
    | 'keto'
    | 'low_carb'
    | 'mediterranean'
    | 'low_sugar'
  cuisines?: string[]
  cuisine_subregions?: string[]
  allergies: string[]
  dislikes: string[]
  pantry_items?: string[]
  meals?: ('breakfast' | 'lunch' | 'dinner')[]
  days?: (1 | 2 | 3 | 4 | 5 | 6 | 7)[]
  equipment: string[]
  cook_time_max_min: number
  weekly_budget_vnd: number
  goal: 'maintain' | 'lose' | 'gain'
  keep_goal_simple?: boolean
  macro_targets?: ApiMacroTargets | null
}

export type ApiPlanMeal = {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7
  meal: 'breakfast' | 'lunch' | 'dinner'
  recipe_id: string
  recipe_name: string
  recipe_name_vi?: string
  recipe_name_en?: string
  servings: number
  est_cost_vnd: number
  kcal_per_serving: number
  reason: string
  reason_vi?: string
  reason_en?: string
}

export type ApiWeeklyPlan = {
  plan_id: string
  week_start: string
  /** Ngày nấu thật (YYYY-MM-DD) của từng ngày trong plan: day i ↔ cook_dates[i-1]. Không có = Thứ 2..CN của week_start. */
  cook_dates?: string[]
  budget_vnd: number
  est_cost_vnd: number
  meals: ApiPlanMeal[]
  summary: string
  summary_vi?: string
  summary_en?: string
  utilization_pct?: number
}

export type ApiRecipe = {
  id: string
  name: string
  name_vi?: string
  name_en?: string
  image_url?: string
  cook_time_min: number
  base_servings: number
  ingredients: {
    ingredient_id?: string
    name: string
    name_vi?: string
    name_en?: string
    qty: number
    unit: string
    unit_vi?: string
    unit_en?: string
  }[]
  steps: { n: number; text: string; text_vi?: string; text_en?: string; minutes?: number }[]
  macros: { kcal: number; protein_g: number; carb_g: number; fat_g: number }
  source: 'seed' | 'web'
  source_name?: string
  source_url?: string
  /** Điểm trung bình thật từ bảng ratings (mọi người dùng); null khi chưa ai chấm. */
  rating_avg?: number | null
  rating_count?: number
}

/** Chỉ 2 siêu thị có giá thật: Co.op Online và GO!. */
export type ApiStoreId = 'go' | 'coop'

export type ApiCartItem = {
  ingredient_id: string
  name: string
  need_qty: number
  need_unit: string
  product_name: string
  pack_qty: number
  pack_unit: string
  packs: number
  unit_price_vnd: number
  line_total_vnd: number
  store: ApiStoreId
  url?: string
  is_estimate?: boolean
  in_pantry?: boolean
}

export type ApiCart = {
  plan_id: string
  store: ApiStoreId
  items: ApiCartItem[]
  total_vnd: number
  store_totals?: Partial<Record<ApiStoreId, number>>
}

export type ApiOrderStatus = 'pending' | 'paid' | 'delivering' | 'delivered'

/** Đơn hàng thật (POST /api/orders, GET /api/orders/[id], simulate-payment). */
export type ApiOrder = {
  order_id: string
  status: ApiOrderStatus
  store: 'coop' | 'go'
  total_vnd: number
  pay_code: string
  qr_url: string
  bank_account: string
  bank_code: string
  items: ApiCartItem[]
  created_at: string
  expires_at: string
  paid_at?: string
  delivered_at?: string
}

export type ApiOrderCreateResponse = ApiOrder
export type ApiOrderStatusResponse = ApiOrder

export type ApiWallet = {
  week_start: string
  budget_vnd: number
  spent_vnd: number
  remaining_vnd: number
  savings_total_vnd: number
  /** Lịch sử sổ cái của tuần (GET /api/wallet, POST /api/savings/transfer). */
  transactions?: { id: string; kind: 'budget' | 'spend' | 'to_savings'; amount_vnd: number; label: string; created_at: string }[]
}

export type ApiTasteProfile = {
  summary: string
  summary_vi?: string
  summary_en?: string
  liked_tags: string[]
  liked_tags_vi?: string[]
  liked_tags_en?: string[]
  disliked_tags: string[]
  disliked_tags_vi?: string[]
  disliked_tags_en?: string[]
  ratings_map?: Record<string, number>
}

/** GET /api/auth/me, POST /api/auth/login|register */
export type ApiSessionUser = {
  id: string
  email: string
  full_name: string
  provider: string
  is_demo: boolean
}

export type ApiErrorBody = {
  error: {
    code: string
    message: string
  }
}

/** Giai đoạn tạo thực đơn mà server báo về theo thời gian thực (POST /api/plan/generate, NDJSON). */
export type PlanStepId = 'guard' | 'retrieve' | 'ai' | 'budget' | 'save'
