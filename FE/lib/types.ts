export type Goal = 'can_bang' | 'giam_can' | 'tang_co'
export type MealSlot = 'sang' | 'trua' | 'toi'
export type StoreId = 'coop' | 'go'
export type DietId = 'binh_thuong' | 'eat_clean' | 'giau_dam' | 'an_chay' | 'thuan_chay' | 'keto' | 'low_carb' | 'dia_trung_hai' | 'it_duong'
export type CuisineId = 'viet' | 'a_dong' | 'au_my'
export type CookTime = 15 | 30 | 60

export interface NutritionTargets {
  kcal: number | null
  protein: number | null
  carbs: number | null
  fat: number | null
}

export interface Profile {
  id: string
  displayName: string
  email: string
  adults: number
  children: number
  goal: Goal | null
  /** null = let the AI decide */
  nutrition: NutritionTargets | null
  mealSlots: MealSlot[]
  /**
   * Chỉ số ngày nấu trong chu kỳ. Có `cookDates` thì đây là [0..n-1] (thứ tự ngày nấu);
   * hồ sơ cũ không có `cookDates` thì 0 = Thứ 2 ... 6 = Chủ nhật của tuần này.
   */
  cookDays: number[]
  /** Ngày nấu thật (YYYY-MM-DD), chọn tự do trong 2 tuần tới, tối đa 7. */
  cookDates?: string[]
  diet: DietId
  /** Selected cuisines mapped to the chosen sub-styles (empty array = any sub-style). */
  cuisines: Partial<Record<CuisineId, string[]>>
  allergies: string[]
  dislikes: string[]
  pantry: string[]
  equipment: string[]
  maxCookMinutes: CookTime
  weeklyBudget: number
}

export interface PlanMeal {
  id: string
  day: number
  slot: MealSlot
  recipeId: string
  recipeName?: string
  recipeNameEn?: string
  cost: number
  kcal: number
  reason: string
  reasonEn?: string
  /** Recipes already shown in this slot, so "Đổi món" keeps rotating. */
  tried?: string[]
}

export interface WeeklyPlan {
  id: string
  /** Ngày thật của từng chỉ số ngày trong plan (meal.day = i ↔ dates[i]). Không có = Thứ 2..CN tuần này. */
  dates?: string[]
  weekLabel: string
  dayNumbers: number[]
  budget: number
  totalCost: number
  savings: number
  filteredOutCount: number
  portionsPerMeal: number
  summary: string
  summaryEn?: string
  meals: PlanMeal[]
}

export interface Ingredient {
  name: string
  nameEn?: string
  group: string
  amount: number
  unit: string
  unitEn?: string
  note?: string
}

export interface Recipe {
  id: string
  title: string
  titleEn?: string
  image: string
  cookMinutes: number
  baseServings: number
  kcalPerServing: number
  proteinG: number
  carbsG: number
  fatG: number
  costPerServing: number
  tags: string[]
  equipment: string
  equipmentId: string
  slots: MealSlot[]
  cuisine: CuisineId
  sub: string
  allergens: string[]
  dislikeTags: string[]
  diets: DietId[]
  pantryUses: string[]
  ingredients: Ingredient[]
  steps: RecipeStep[]
  avgRating: number
  ratingCount: number
  /** 'web' = found by Savory AI on the open web, 'catalog' = normalized Savory library */
  source: 'catalog' | 'web'
  sourceName: string
  sourceUrl: string
}

export interface RecipeStep {
  text: string
  textEn?: string
  minutes: number
}

export interface Store {
  id: StoreId
  name: string
  short: string
  tint: string
  /** Search URL with a {q} placeholder */
  searchUrl: string
}

export interface Order {
  id: string
  storeId: StoreId
  total: number
  itemCount: number
  transferCode: string
  createdAt: number
  status: 'pending' | 'paid'
  paidAt?: number
  /** Có khi đơn được tạo qua API thật (Supabase + SePay). */
  server?: boolean
  qrUrl?: string
  bankAccount?: string
  bankCode?: string
  expiresAt?: number
  deliveryStatus?: 'paid' | 'delivering' | 'delivered'
}

export interface CartItem {
  id: string
  name: string
  nameEn?: string
  quantityLabel: string
  quantityLabelEn?: string
  category: string
  prices: Record<StoreId, number>
  recipeIds: string[]
  url?: string
  urls?: Partial<Record<StoreId, string>>
  isEstimate?: boolean
  inPantry?: boolean
}

export interface Cart {
  items: CartItem[]
  stores: Store[]
  selectedStore: StoreId
}

export interface WalletTransaction {
  id: string
  label: string
  date: string
  amount: number
  kind: 'tiet_kiem' | 'di_cho'
}

export interface Wallet {
  savingsBalance: number
  goalName: string
  goalAmount: number
  streakWeeks: number
  transactions: WalletTransaction[]
}

export interface TasteProfile {
  ratings: Record<string, number>
  tagAffinity: Record<string, number>
  /** Traits learned from low-rating feedback, e.g. "Món nhiều dầu mỡ" */
  traits: string[]
  feedback: Record<string, { reasons: string[]; text: string; at: number }>
  aiSummary?: string
  aiSummaryEn?: string
  aiLikedTags?: string[]
  aiLikedTagsEn?: string[]
  aiDislikedTags?: string[]
  aiDislikedTagsEn?: string[]
}
