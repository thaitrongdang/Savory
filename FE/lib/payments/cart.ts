import type { SupabaseClient } from '@supabase/supabase-js';
import type { Cart, CartItem, Recipe, Store, WeeklyPlan } from '@/lib/contract';
import { STORES } from '@/lib/contract';
import {
  type BaseUnit,
  loadStorePrices,
  matchProduct,
  normalizeName,
  toBaseUnit,
  unitsCompatible,
} from './prices';

type Deps = {
  admin: SupabaseClient;
  getRecipe: (recipeId: string, servings: number) => Promise<Recipe>;
  estimateIngredientCost: (ingredientId: string, qty: number, unit: string, store?: string) => Promise<number>;
};

type Need = { key: string; name: string; qty: number; unit: BaseUnit; ingredient_id?: string };

type PriceRow = {
  ingredient_id: string;
  store: Store;
  product_name: string;
  pack_qty: number;
  pack_unit: string;
  price_vnd: number;
  url: string | null;
};

/**
 * Gom nguyên liệu của cả tuần → cộng dồn theo nguyên liệu → quy ra số gói → tính giá cho từng siêu thị.
 * Thứ tự lấy giá: ingredient_prices (đã map) → khớp tên trực tiếp trong store_prices → giá ước tính.
 * Không chỉ định siêu thị thì chọn nơi rẻ nhất.
 */
export async function buildCartFromPlan(
  plan: WeeklyPlan,
  opts: { store?: Store; pantryItems?: string[] },
  deps: Deps,
): Promise<Cart> {
  // 1. Nguyên liệu từng món (mỗi cặp món × khẩu phần chỉ lấy 1 lần)
  const recipeCache = new Map<string, Promise<Recipe>>();
  const needs = new Map<string, Need>();
  for (const m of plan.meals) {
    const k = `${m.recipe_id}|${m.servings}`;
    if (!recipeCache.has(k)) recipeCache.set(k, deps.getRecipe(m.recipe_id, m.servings));
  }
  for (const m of plan.meals) {
    let recipe: Recipe;
    try {
      recipe = await recipeCache.get(`${m.recipe_id}|${m.servings}`)!;
    } catch {
      continue; // món không còn tồn tại: bỏ qua thay vì làm hỏng cả giỏ
    }
    for (const ing of recipe.ingredients) {
      if (!ing.name || !(ing.qty > 0)) continue;
      const base = toBaseUnit(ing.qty, ing.unit);
      const key = `${normalizeName(ing.name)}|${base.unit}`;
      const cur = needs.get(key);
      if (cur) cur.qty += base.qty;
      else needs.set(key, { key, name: ing.name, qty: base.qty, unit: base.unit });
    }
  }

  // 2. Tra id nguyên liệu + giá đã map
  const norms = [...new Set([...needs.values()].map((n) => normalizeName(n.name)))];
  const idByNorm = new Map<string, string>();
  if (norms.length) {
    const { data } = await deps.admin.from('ingredients').select('id, name_norm').in('name_norm', norms);
    for (const r of data ?? []) idByNorm.set(r.name_norm, r.id);
  }
  for (const n of needs.values()) n.ingredient_id = idByNorm.get(normalizeName(n.name));

  const ids = [...new Set([...idByNorm.values()])];
  const mapped = new Map<string, PriceRow>(); // `${ingredient_id}|${store}`
  if (ids.length) {
    const { data } = await deps.admin
      .from('ingredient_prices')
      .select('ingredient_id, store, product_name, pack_qty, pack_unit, price_vnd, url')
      .in('ingredient_id', ids);
    for (const r of (data ?? []) as PriceRow[]) mapped.set(`${r.ingredient_id}|${r.store}`, r);
  }
  const storeRows = await loadStorePrices(deps.admin);

  // 3. Tính từng dòng cho từng siêu thị
  const pantry = (opts.pantryItems ?? []).map(normalizeName).filter(Boolean);
  const byStore: Record<Store, CartItem[]> = { coop: [], go: [] };

  for (const n of needs.values()) {
    const norm = normalizeName(n.name);
    const inPantry = pantry.some((p) => norm === p || norm.startsWith(p + ' ') || p.startsWith(norm + ' '));
    const ingredientId = n.ingredient_id ?? `name:${norm}`;
    const needQty = Math.round(n.qty * 10) / 10;

    for (const store of STORES) {
      const base = {
        ingredient_id: ingredientId,
        name: n.name,
        need_qty: needQty,
        need_unit: n.unit,
        store,
        ...(inPantry ? { in_pantry: true } : {}),
      };
      const pr = n.ingredient_id ? mapped.get(`${n.ingredient_id}|${store}`) : undefined;
      const match = pr ? null : matchProduct(n.name, store, n.unit, storeRows, n.qty);
      const product = pr
        ? { name: pr.product_name, pack: toBaseUnit(Number(pr.pack_qty), pr.pack_unit), price: pr.price_vnd, url: pr.url }
        : match && match.score >= 2.5
          ? { name: match.row.name, pack: match.pack, price: match.row.price_vnd, url: match.row.url }
          : null;

      if (product) {
        const packs = unitsCompatible(n.unit, product.pack.unit)
          ? Math.max(1, Math.ceil(n.qty / product.pack.qty - 1e-9))
          : 1;
        byStore[store].push({
          ...base,
          product_name: product.name,
          pack_qty: product.pack.qty,
          pack_unit: product.pack.unit,
          packs,
          unit_price_vnd: product.price,
          line_total_vnd: packs * product.price,
          url: product.url ?? undefined,
        });
      } else {
        const est = await deps.estimateIngredientCost(ingredientId, n.qty, n.unit, store);
        byStore[store].push({
          ...base,
          product_name: `${n.name} (giá ước tính)`,
          pack_qty: needQty,
          pack_unit: n.unit,
          packs: 1,
          unit_price_vnd: est,
          line_total_vnd: est,
          is_estimate: true,
        });
      }
    }
  }

  // Tổng không tính món đã có ở nhà (màn giỏ hàng bỏ tick sẵn)
  const total = (items: CartItem[]) => items.reduce((s, i) => s + (i.in_pantry ? 0 : i.line_total_vnd), 0);
  const store_totals = { coop: total(byStore.coop), go: total(byStore.go) };
  const store: Store = opts.store ?? (store_totals.go < store_totals.coop ? 'go' : 'coop');
  const items = byStore[store].sort((a, b) => Number(!!a.in_pantry) - Number(!!b.in_pantry) || b.line_total_vnd - a.line_total_vnd);

  return { plan_id: plan.plan_id, store, items, total_vnd: store_totals[store], store_totals };
}
