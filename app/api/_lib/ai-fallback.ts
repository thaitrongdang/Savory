/**
 * BẢN DỰ PHÒNG cho các hàm AI ở PROJECT.md mục 6.4, dùng tới khi Đăng merge `lib/ai/index.ts`.
 * Cùng chữ ký với contract. Ưu tiên lấy món thật trong DB (nếu Đăng đã seed recipes),
 * không có thì dùng món mẫu MOCK_RECIPES. Không gọi OpenAI.
 */
import type { Day, MealType, PlanMeal, Profile, Recipe, TasteProfile, WeeklyPlan } from '@/lib/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { estimateCost, loadStorePrices, normalizeName, toBaseUnit } from '@/lib/payments/prices';
import type { Store } from '@/lib/types';
import { MOCK_RECIPES, type MockRecipe } from './mock-recipes';
import { currentWeekStart } from './week';

type Candidate = Pick<MockRecipe, 'id' | 'name' | 'meal_type' | 'allergens' | 'diet_tags' | 'macros'>;

const ALL_MEALS: MealType[] = ['breakfast', 'lunch', 'dinner'];
const ALL_DAYS: Day[] = [1, 2, 3, 4, 5, 6, 7];

async function loadCandidates(): Promise<Candidate[]> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('recipes')
      .select('id, name, meal_type, allergens, diet_tags, macros')
      .limit(300);
    if (data && data.length >= 6) return data as Candidate[];
  } catch {
    // DB chưa sẵn sàng → dùng món mẫu
  }
  return MOCK_RECIPES;
}

function isAllowed(r: Candidate, profile: Profile) {
  const allergies = profile.allergies.map(normalizeName);
  const dislikes = profile.dislikes.map(normalizeName);
  const allergens = (r.allergens ?? []).map(normalizeName);
  const name = normalizeName(r.name);
  if (allergies.some((a) => allergens.includes(a) || name.includes(a))) return false;
  if (dislikes.some((d) => d && name.includes(d))) return false;
  if (profile.diet === 'vegetarian' || profile.diet === 'vegan') {
    return (r.diet_tags ?? []).includes(profile.diet) || (r.diet_tags ?? []).includes('vegan');
  }
  return true;
}

function pickMeals(profile: Profile, budgetVnd: number, candidates: Candidate[]): PlanMeal[] {
  const meals = profile.meals?.length ? profile.meals : ALL_MEALS;
  const days = profile.days?.length ? profile.days : ALL_DAYS;
  const servings = Math.max(1, Math.ceil(profile.household_size));
  const allowed = candidates.filter((r) => isAllowed(r, profile));
  const pool = allowed.length ? allowed : candidates;

  const used = new Map<string, number>();
  const slots: PlanMeal[] = [];
  let i = 0;
  for (const day of [...days].sort()) {
    for (const meal of ALL_MEALS.filter((m) => meals.includes(m))) {
      const forMeal = pool.filter((r) => (r.meal_type ?? []).includes(meal));
      const list = forMeal.length ? forMeal : pool;
      // xoay vòng, mỗi món tối đa 2 lần/tuần nếu đủ món
      let r = list[i % list.length];
      for (let k = 0; k < list.length; k++) {
        const c = list[(i + k) % list.length];
        if ((used.get(c.id) ?? 0) < 2) {
          r = c;
          break;
        }
      }
      used.set(r.id, (used.get(r.id) ?? 0) + 1);
      i++;
      slots.push({
        day: day as Day,
        meal,
        recipe_id: r.id,
        recipe_name: r.name,
        servings,
        est_cost_vnd: 0,
        kcal_per_serving: Math.round(r.macros?.kcal ?? 0),
        reason: 'Món mẫu (AI chưa kết nối) — hợp khẩu vị và ngân sách của bạn.',
      });
    }
  }
  // Chia ngân sách: ~85% ngân sách cho cả tuần, bữa sáng rẻ hơn.
  const weight = (m: MealType) => (m === 'breakfast' ? 0.6 : 1);
  const totalWeight = slots.reduce((s, m) => s + weight(m.meal), 0) || 1;
  for (const m of slots) {
    m.est_cost_vnd = Math.floor((budgetVnd * 0.85 * weight(m.meal)) / totalWeight / 1000) * 1000;
  }
  return slots;
}

export async function generateWeeklyPlan(
  _userId: string,
  profile: Profile,
  budgetVnd: number,
): Promise<WeeklyPlan> {
  const meals = pickMeals(profile, budgetVnd, await loadCandidates());
  const est = meals.reduce((s, m) => s + m.est_cost_vnd, 0);
  return {
    plan_id: '',
    week_start: currentWeekStart(),
    budget_vnd: budgetVnd,
    est_cost_vnd: est,
    meals,
    summary: `Thực đơn mẫu ${meals.length} bữa, dự kiến ${est.toLocaleString('vi-VN')}đ trên ngân sách ${budgetVnd.toLocaleString('vi-VN')}đ.`,
  };
}

export async function swapMeal(
  plan: WeeklyPlan,
  day: number,
  meal: string,
  profile: Profile,
): Promise<WeeklyPlan> {
  const idx = plan.meals.findIndex((m) => m.day === day && m.meal === meal);
  if (idx < 0) return plan;
  const current = plan.meals[idx];
  const inPlan = new Set(plan.meals.map((m) => m.recipe_id));
  const options = (await loadCandidates()).filter(
    (r) => r.id !== current.recipe_id && (r.meal_type ?? []).includes(meal as MealType) && isAllowed(r, profile),
  );
  const next = options.find((r) => !inPlan.has(r.id)) ?? options[0];
  if (!next) return plan;
  const meals = [...plan.meals];
  meals[idx] = {
    ...current,
    recipe_id: next.id,
    recipe_name: next.name,
    kcal_per_serving: Math.round(next.macros?.kcal ?? 0),
    reason: 'Món thay thế cùng loại bữa, giữ trong ngân sách.',
  };
  return { ...plan, meals };
}

function roundQty(qty: number, unit: string) {
  if (normalizeName(unit) === 'cai' || normalizeName(unit) === 'qua') return Math.max(1, Math.round(qty));
  return qty >= 10 ? Math.round(qty) : Math.round(qty * 10) / 10;
}

export async function getRecipe(recipeId: string, servings: number): Promise<Recipe> {
  let base: Recipe | null = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('recipes')
      .select(
        'id, name, image_url, cook_time_min, base_servings, steps, macros, source, source_name, source_url, recipe_ingredients(qty, unit, ingredients(name))',
      )
      .eq('id', recipeId)
      .maybeSingle();
    if (data) {
      const ri = (data.recipe_ingredients ?? []) as unknown as {
        qty: number;
        unit: string;
        ingredients: { name: string } | null;
      }[];
      base = {
        id: data.id,
        name: data.name,
        image_url: data.image_url ?? undefined,
        cook_time_min: data.cook_time_min ?? 0,
        base_servings: data.base_servings ?? 1,
        steps: data.steps ?? [],
        macros: data.macros ?? { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
        source: data.source ?? 'seed',
        source_name: data.source_name ?? undefined,
        source_url: data.source_url ?? undefined,
        ingredients: ri.map((x) => ({ name: x.ingredients?.name ?? '', qty: Number(x.qty), unit: x.unit })),
      };
    }
  } catch {
    // bỏ qua, thử món mẫu
  }
  if (!base) {
    const mock = MOCK_RECIPES.find((r) => r.id === recipeId);
    if (!mock) throw new Error('RECIPE_NOT_FOUND');
    base = {
      id: mock.id,
      name: mock.name,
      image_url: mock.image_url,
      cook_time_min: mock.cook_time_min,
      base_servings: mock.base_servings,
      ingredients: mock.ingredients,
      steps: mock.steps,
      macros: mock.macros,
      source: mock.source,
      source_name: mock.source_name,
      source_url: mock.source_url,
    };
  }
  const factor = servings / (base.base_servings || 1);
  return {
    ...base,
    ingredients: base.ingredients.map((i) => ({ ...i, qty: roundQty(i.qty * factor, i.unit) })),
  };
}

export async function updateTasteProfile(userId: string): Promise<void> {
  console.info('[ai-fallback] updateTasteProfile bỏ qua (chưa có lib/ai)', userId);
}

export async function getTasteProfile(userId: string): Promise<TasteProfile> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('taste_profiles')
      .select('summary, liked_tags, disliked_tags')
      .eq('user_id', userId)
      .maybeSingle();
    if (data) {
      return {
        summary: data.summary ?? '',
        liked_tags: (data.liked_tags as string[]) ?? [],
        disliked_tags: (data.disliked_tags as string[]) ?? [],
      };
    }
  } catch {
    // bỏ qua
  }
  return {
    summary: 'Savory chưa đủ lượt chấm sao để hiểu khẩu vị của bạn. Hãy chấm vài món nhé!',
    liked_tags: [],
    disliked_tags: [],
  };
}

export async function estimateIngredientCost(
  ingredientId: string,
  qty: number,
  unit: string,
  store?: string,
): Promise<number> {
  const admin = createAdminClient();
  const rows = await loadStorePrices(admin);
  let category: string | null = null;
  if (!ingredientId.startsWith('name:')) {
    const { data } = await admin.from('ingredients').select('category').eq('id', ingredientId).maybeSingle();
    category = data?.category ?? null;
  } else {
    // Chưa có trong bảng ingredients: lấy nhóm phổ biến nhất của các sản phẩm có tên chứa nguyên liệu.
    const n = ingredientId.slice(5);
    const counts = new Map<string, number>();
    for (const r of rows) {
      if (` ${normalizeName(r.name)} `.includes(` ${n} `)) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    category = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }
  const base = toBaseUnit(qty, unit);
  return estimateCost(base.qty, base.unit, rows, { category, store: store as Store | undefined });
}
