import type { Cart, CartItem, CookTime, CuisineId, DietId, Goal, MealSlot, Order, PlanMeal, Profile, Recipe, Store, WalletTransaction, WeeklyPlan } from '@/lib/types'
import { getCatalogIngredient } from '@/lib/ai/dietary-catalog'
import { portionsOf } from '@/lib/planner'
import { addDaysIso, cycleLabel, dayNumberOf } from '@/lib/cookDates'
import { currentMondayIso } from '@/lib/calendar'
import type { ApiCart, ApiOrder, ApiPlanMeal, ApiProfile, ApiRecipe, ApiWallet, ApiWeeklyPlan } from './contracts'

const DIET_TO_API: Record<DietId, ApiProfile['diet']> = {
  binh_thuong: 'none',
  eat_clean: 'eat_clean',
  giau_dam: 'high_protein',
  an_chay: 'vegetarian',
  thuan_chay: 'vegan',
  keto: 'keto',
  low_carb: 'low_carb',
  dia_trung_hai: 'mediterranean',
  it_duong: 'low_sugar',
}

const API_TO_DIET: Record<ApiProfile['diet'], DietId> = {
  none: 'binh_thuong',
  eat_clean: 'eat_clean',
  high_protein: 'giau_dam',
  vegetarian: 'an_chay',
  vegan: 'thuan_chay',
  keto: 'keto',
  low_carb: 'low_carb',
  mediterranean: 'dia_trung_hai',
  low_sugar: 'it_duong',
}

const GOAL_TO_API: Record<Goal, ApiProfile['goal']> = {
  can_bang: 'maintain',
  giam_can: 'lose',
  tang_co: 'gain',
}

const API_TO_GOAL: Record<ApiProfile['goal'], Goal> = {
  maintain: 'can_bang',
  lose: 'giam_can',
  gain: 'tang_co',
}

const SLOT_TO_API: Record<MealSlot, ApiPlanMeal['meal']> = {
  sang: 'breakfast',
  trua: 'lunch',
  toi: 'dinner',
}

const API_TO_SLOT: Record<ApiPlanMeal['meal'], MealSlot> = {
  breakfast: 'sang',
  lunch: 'trua',
  dinner: 'toi',
}

const CUISINE_TO_API: Record<CuisineId, string> = {
  viet: 'viet_nam',
  a_dong: 'a_dong',
  au_my: 'au_my',
}

const EQUIP_TO_API: Record<string, string> = {
  bep: 'stove',
  noi_com: 'rice_cooker',
  noi_chien: 'air_fryer',
  chao: 'nonstick_pan',
  vi_song: 'microwave',
  lo_nuong: 'oven',
  may_xay: 'blender',
  noi_ap_suat: 'pressure_cooker',
  noi_dien: 'electric_pot',
  noi_hap: 'steamer',
  ap_suat: 'pressure_cooker',
  lau: 'electric_pot',
  xung_hap: 'steamer',
}

const API_TO_EQUIP: Record<string, string> = Object.fromEntries(
  Object.entries(EQUIP_TO_API).map(([k, v]) => [v, k]),
)

export function toApiProfile(p: Profile): ApiProfile {
  const cuisines = Object.keys(p.cuisines) as CuisineId[]
  const subregions = cuisines.flatMap((c) => p.cuisines[c] ?? [])
  return {
    household_size: portionsOf(p),
    adults: p.adults,
    kids: p.children,
    diet: DIET_TO_API[p.diet] ?? 'none',
    cuisines: cuisines.map((c) => CUISINE_TO_API[c] ?? c),
    cuisine_subregions: subregions,
    allergies: p.allergies,
    dislikes: p.dislikes,
    pantry_items: p.pantry,
    meals: p.mealSlots.map((s) => SLOT_TO_API[s]),
    days: p.cookDays.map((d) => (d + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7),
    equipment: p.equipment.map((e) => EQUIP_TO_API[e] ?? e),
    cook_time_max_min: p.maxCookMinutes,
    weekly_budget_vnd: p.weeklyBudget,
    goal: p.goal ? GOAL_TO_API[p.goal] : 'maintain',
    keep_goal_simple: p.nutrition === null,
    macro_targets: p.nutrition
      ? {
          kcal_per_day: p.nutrition.kcal ?? 1900,
          protein_g: p.nutrition.protein ?? 95,
          carb_g: p.nutrition.carbs ?? 210,
          fat_g: p.nutrition.fat ?? 60,
        }
      : null,
  }
}

export function fromApiProfile(api: ApiProfile, base: Pick<Profile, 'id' | 'displayName' | 'email'>): Profile {
  const cookTime: CookTime = api.cook_time_max_min <= 15 ? 15 : api.cook_time_max_min <= 30 ? 30 : 60
  const cuisines: Partial<Record<CuisineId, string[]>> = {}
  for (const c of api.cuisines ?? ['viet_nam']) {
    const id: CuisineId = c === 'a_dong' ? 'a_dong' : c === 'au_my' ? 'au_my' : 'viet'
    cuisines[id] = api.cuisine_subregions ?? []
  }
  return {
    ...base,
    adults: api.adults ?? Math.max(1, Math.round(api.household_size)),
    children: api.kids ?? 0,
    goal: api.keep_goal_simple ? null : API_TO_GOAL[api.goal] ?? 'can_bang',
    nutrition: api.macro_targets
      ? {
          kcal: api.macro_targets.kcal_per_day,
          protein: api.macro_targets.protein_g,
          carbs: api.macro_targets.carb_g,
          fat: api.macro_targets.fat_g,
        }
      : null,
    mealSlots: (api.meals ?? ['lunch', 'dinner']).map((m) => API_TO_SLOT[m]),
    cookDays: (api.days ?? [1, 2, 3, 4, 5, 6, 7]).map((d) => Math.max(0, Math.min(6, d - 1))),
    diet: API_TO_DIET[api.diet] ?? 'binh_thuong',
    cuisines,
    allergies: api.allergies ?? [],
    dislikes: api.dislikes ?? [],
    pantry: api.pantry_items ?? [],
    equipment: (api.equipment ?? []).map((e) => API_TO_EQUIP[e] ?? e),
    maxCookMinutes: cookTime,
    weeklyBudget: api.weekly_budget_vnd,
  }
}

export function toApiWeeklyPlan(plan: WeeklyPlan, recipeNameOf: (id: string) => string): ApiWeeklyPlan {
  return {
    plan_id: plan.id,
    week_start: '2026-11-30',
    budget_vnd: plan.budget,
    est_cost_vnd: plan.totalCost,
    summary: plan.summary,
    meals: plan.meals.map((m) => ({
      day: (m.day + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7,
      meal: SLOT_TO_API[m.slot],
      recipe_id: m.recipeId,
      recipe_name: recipeNameOf(m.recipeId),
      servings: plan.portionsPerMeal,
      est_cost_vnd: m.cost,
      kcal_per_serving: m.kcal,
      reason: m.reason,
    })),
  }
}

export function fromApiWeeklyPlan(api: ApiWeeklyPlan, fallbackPortions = 2): WeeklyPlan {
  const meals: PlanMeal[] = api.meals.map((m) => {
    const day = Math.max(0, Math.min(6, m.day - 1))
    const slot = API_TO_SLOT[m.meal]
    return {
      id: `d${day}-${slot}`,
      day,
      slot,
      recipeId: m.recipe_id,
      recipeName: m.recipe_name_vi ?? m.recipe_name,
      recipeNameEn: m.recipe_name_en ?? m.recipe_name,
      cost: m.est_cost_vnd,
      kcal: m.kcal_per_serving,
      reason: m.reason_vi ?? m.reason,
      reasonEn: m.reason_en ?? m.reason,
      tried: [m.recipe_id],
    }
  })
  // Ngày thật của từng ngày trong plan: ngày tự chọn (cook_dates) hoặc Thứ 2..CN của tuần đó.
  const monday = api.week_start || currentMondayIso()
  const dates = api.cook_dates?.length ? api.cook_dates : Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i))
  const span = api.cook_dates?.length ? dates : [dates[0], dates[6]]
  return {
    id: api.plan_id,
    dates,
    weekLabel: cycleLabel(span, 'vi'),
    dayNumbers: dates.map(dayNumberOf),
    budget: api.budget_vnd,
    totalCost: api.est_cost_vnd,
    savings: api.budget_vnd - api.est_cost_vnd,
    filteredOutCount: 0,
    portionsPerMeal: api.meals[0]?.servings ?? fallbackPortions,
    summary: api.summary_vi ?? api.summary,
    summaryEn: api.summary_en ?? api.summary,
    meals,
  }
}

/** Các trường thêm mà AI của Đăng trả kèm `GET /api/recipes/[id]` (ngoài contract tối thiểu). */
type ApiRecipeExtra = ApiRecipe & {
  meal_type?: ApiPlanMeal['meal'][]
  diet_tags?: string[]
  allergens?: string[]
  equipment?: string[]
  cuisine?: string
  cuisine_subregion?: string | null
  est_cost_per_serving_vnd?: number
}

const SPICE_HINT = /(muối|đường|tiêu|nước mắm|dầu|hạt nêm|bột ngọt|xì dầu|nước tương|tỏi|hành|gừng|sả|ớt|rau thơm|giấm|chanh)/i
const API_TO_CUISINE: Record<string, CuisineId> = { viet_nam: 'viet', a_dong: 'a_dong', au_my: 'au_my' }
const EQUIP_LABEL: Record<string, string> = {
  stove: 'Bếp gas / bếp từ',
  rice_cooker: 'Nồi cơm điện',
  air_fryer: 'Nồi chiên không dầu',
  nonstick_pan: 'Chảo chống dính',
  microwave: 'Lò vi sóng',
  oven: 'Lò nướng',
  blender: 'Máy xay',
  pressure_cooker: 'Nồi áp suất',
  electric_pot: 'Nồi lẩu điện',
  steamer: 'Xửng hấp',
}

/** Món từ API (DB, id UUID) → kiểu `Recipe` mà các màn FE đang dùng (giữ đầy đủ trường song ngữ VI/EN). */
export function fromApiRecipe(api: ApiRecipe, opts: { costPerServing?: number; fallbackImage?: string } = {}): Recipe {
  const r = api as ApiRecipeExtra
  const equipKey = r.equipment?.[0] ?? 'stove'
  const diets = (r.diet_tags ?? [])
    .map((d) => API_TO_DIET[d as ApiProfile['diet']])
    .filter((d): d is DietId => !!d)
  const rawTags = [
    ...(r.cook_time_min <= 30 ? ['Dưới 30 phút'] : ['Đậm đà cơm nhà']),
    ...(r.cuisine_subregion ? [r.cuisine_subregion] : []),
  ]
  // Điểm đánh giá thật từ bảng ratings (API tổng hợp); chưa ai chấm thì 0 và giao diện ghi "Chưa có lượt chấm".
  const ratingCount = r.rating_count ?? 0
  const avgRating = ratingCount > 0 ? Number((r.rating_avg ?? 0).toFixed(1)) : 0

  return {
    id: r.id,
    title: r.name_vi ?? r.name,
    titleEn: r.name_en ?? r.name,
    image: r.image_url || opts.fallbackImage || '/assets/food/comnha.jpg',
    cookMinutes: r.cook_time_min,
    baseServings: r.base_servings,
    kcalPerServing: Math.round(r.macros?.kcal ?? 0),
    proteinG: Math.round(r.macros?.protein_g ?? 0),
    carbsG: Math.round(r.macros?.carb_g ?? 0),
    fatG: Math.round(r.macros?.fat_g ?? 0),
    costPerServing: opts.costPerServing ?? r.est_cost_per_serving_vnd ?? 0,
    tags: rawTags,
    equipment: EQUIP_LABEL[equipKey] ?? equipKey,
    equipmentId: API_TO_EQUIP[equipKey] ?? 'bep',
    slots: (r.meal_type ?? ['lunch', 'dinner']).map((m) => API_TO_SLOT[m]).filter(Boolean),
    cuisine: API_TO_CUISINE[r.cuisine ?? ''] ?? 'viet',
    sub: r.cuisine_subregion ?? '',
    allergens: r.allergens ?? [],
    dislikeTags: [],
    diets: diets.length ? diets : ['binh_thuong'],
    pantryUses: [],
    ingredients: r.ingredients.map((i) => {
      const catItem = i.ingredient_id ? getCatalogIngredient(i.ingredient_id) : undefined
      const nameVi = i.name_vi ?? i.name
      const nameEn = i.name_en ?? catItem?.name_en ?? i.name
      const unitVi = i.unit_vi ?? i.unit
      const unitEn = i.unit_en ?? (unitVi === 'cái' ? 'pcs' : unitVi)
      return {
        name: nameVi,
        nameEn,
        group: SPICE_HINT.test(nameVi) ? 'Gia vị & rau thơm' : 'Nguyên liệu chính',
        amount: i.qty,
        unit: unitVi,
        unitEn,
      }
    }),
    steps: r.steps.map((s) => ({
      text: s.text_vi ?? s.text,
      textEn: s.text_en ?? s.text,
      minutes: s.minutes ?? 5,
    })),
    avgRating,
    ratingCount,
    source: r.source === 'web' ? 'web' : 'catalog',
    sourceName: r.source_name ?? 'Savory Bếp Chuẩn Hóa',
    sourceUrl: r.source_url || 'https://cookpad.com/vn',
  }
}

const CATEGORY_GROUP_VI: Record<string, string> = {
  thit_heo: 'Thịt & cá',
  thit_bo: 'Thịt & cá',
  ga_vit: 'Thịt & cá',
  ca: 'Thịt & cá',
  hai_san: 'Thịt & cá',
  che_bien: 'Thịt & cá',
  trung: 'Trứng & đậu',
  dau_hu: 'Trứng & đậu',
  rau_la: 'Rau củ',
  cu_qua: 'Rau củ',
  sua_bo: 'Trái cây & sữa',
  gao_ngu_coc: 'Đồ khô & gia vị',
  bun_mi_pho: 'Đồ khô & gia vị',
  dau_an: 'Đồ khô & gia vị',
  gia_vi: 'Đồ khô & gia vị',
}

export const REAL_STORES: Store[] = [
  {
    id: 'coop',
    name: 'Co.op Online',
    short: 'Co.op',
    tint: '#0F6CBD',
    searchUrl: 'https://cooponline.vn/tim-kiem?q={q}',
  },
  {
    id: 'go',
    name: 'Siêu thị GO!',
    short: 'GO!',
    tint: '#DC2626',
    searchUrl: 'https://sieuthi-go.vn/search?q={q}',
  },
]

/**
 * Gộp kết quả giỏ hàng thật từ `/api/cart/from-plan` của cả Co.op Online & GO!
 * thành đúng cấu trúc `Cart` của FE (kèm danh sách ID nguyên liệu có sẵn ở nhà `pantryIds`).
 */
export function fromApiCarts(coopCart: ApiCart, goCart: ApiCart): { cart: Cart; pantryIds: string[] } {
  const goByIng = new Map(goCart.items.map((it) => [`${it.ingredient_id}|${it.need_unit}`, it]))
  const pantryIds: string[] = []

  const items: CartItem[] = coopCart.items.map((cItem) => {
    const key = `${cItem.ingredient_id}|${cItem.need_unit}`
    const gItem = goByIng.get(key)
    const cat = getCatalogIngredient(cItem.ingredient_id)
    const group = (cat ? CATEGORY_GROUP_VI[cat.category] : undefined) ?? (SPICE_HINT.test(cItem.name) ? 'Đồ khô & gia vị' : 'Rau củ')

    const itemId = `real-${key}`
    if (cItem.in_pantry || gItem?.in_pantry) {
      pantryIds.push(itemId)
    }

    const coopPrice = cItem.line_total_vnd
    const goPrice = gItem ? gItem.line_total_vnd : cItem.line_total_vnd
    const unitEn = cItem.need_unit === 'cái' ? 'pcs' : cItem.need_unit
    const packUnitEn = cItem.pack_unit === 'cái' ? 'pcs' : cItem.pack_unit

    const qtyVi = cItem.is_estimate
      ? `Cần ${cItem.need_qty}${cItem.need_unit} · giá ước tính nhóm`
      : `Cần ${cItem.need_qty}${cItem.need_unit} · ${cItem.packs} gói × ${cItem.pack_qty}${cItem.pack_unit}`
    const qtyEn = cItem.is_estimate
      ? `Need ${cItem.need_qty}${unitEn} · category median est.`
      : `Need ${cItem.need_qty}${unitEn} · ${cItem.packs} pack × ${cItem.pack_qty}${packUnitEn}`

    return {
      id: itemId,
      name: cItem.name,
      nameEn: cat?.name_en ?? cItem.name,
      quantityLabel: qtyVi,
      quantityLabelEn: qtyEn,
      category: group,
      prices: {
        coop: coopPrice,
        go: goPrice,
      },
      recipeIds: [],
      url: cItem.url ?? gItem?.url,
      urls: {
        coop: cItem.url,
        go: gItem?.url,
      },
      isEstimate: Boolean(cItem.is_estimate),
      inPantry: Boolean(cItem.in_pantry),
    }
  })

  const coopTotal = items.filter((i) => !pantryIds.includes(i.id)).reduce((s, i) => s + i.prices.coop, 0)
  const goTotal = items.filter((i) => !pantryIds.includes(i.id)).reduce((s, i) => s + i.prices.go, 0)
  const selectedStore = goTotal < coopTotal ? 'go' : 'coop'

  return {
    cart: {
      items,
      stores: REAL_STORES,
      selectedStore,
    },
    pantryIds,
  }
}

/** Đơn thật từ API → kiểu `Order` của FE (status FE chỉ có pending/paid; trạng thái giao hàng để riêng). */
export function fromApiOrder(api: ApiOrder): Order {
  return {
    id: api.order_id,
    storeId: api.store,
    total: api.total_vnd,
    itemCount: api.items.length,
    transferCode: api.pay_code,
    createdAt: new Date(api.created_at).getTime(),
    status: api.status === 'pending' ? 'pending' : 'paid',
    ...(api.paid_at ? { paidAt: new Date(api.paid_at).getTime() } : {}),
    server: true,
    qrUrl: api.qr_url,
    bankAccount: api.bank_account,
    bankCode: api.bank_code,
    expiresAt: new Date(api.expires_at).getTime(),
    ...(api.status !== 'pending' ? { deliveryStatus: api.status } : {}),
  }
}

/** Ví thật từ API → số liệu cho màn Ví. */
export function fromApiWallet(api: ApiWallet): {
  budget: number
  spent: number
  remaining: number
  savings: number
  transactions: WalletTransaction[]
  transferredThisWeek: boolean
} {
  const today = new Date().toDateString()
  const txs = api.transactions ?? []
  return {
    budget: api.budget_vnd,
    spent: api.spent_vnd,
    remaining: api.remaining_vnd,
    savings: api.savings_total_vnd,
    transferredThisWeek: txs.some((t) => t.kind === 'to_savings'),
    transactions: txs
      .filter((t) => t.kind !== 'budget')
      .map((t) => {
        const d = new Date(t.created_at)
        return {
          id: t.id,
          label: t.label,
          date: d.toDateString() === today ? 'Hôm nay' : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
          // Màn Ví: tiết kiệm hiện số dương (tiền vào sổ), đi chợ hiện số âm.
          amount: t.kind === 'to_savings' ? -t.amount_vnd : t.amount_vnd,
          kind: t.kind === 'to_savings' ? 'tiet_kiem' : 'di_cho',
        }
      }),
  }
}
