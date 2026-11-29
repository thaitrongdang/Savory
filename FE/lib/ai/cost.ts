import fs from 'node:fs';
import path from 'node:path';
import { STORES, type Cart, type CartItem, type Store, type WeeklyPlan } from '@/lib/contract';
import {
  type BaseUnit,
  type StorePriceRow,
  estimateCost,
  loadStorePrices,
  matchProduct,
  normalizeName,
  toBaseUnit,
  unitsCompatible,
} from '@/lib/payments/prices';
import { createAdminClient } from '@/lib/supabase/admin';
import type { BilingualRecipe, Locale } from './types';
import {
  INGREDIENT_CATALOG,
  getCatalogIngredient,
  type CatalogIngredient,
} from './dietary-catalog';
import { normalizeVietnameseText, toAsciiSearchKey } from './normalize';
import { findRecipeInMemory } from './rag';
import { scaleIngredientQuantity } from './recipe';

export const STORE_DISPLAY_NAMES: Record<Store, string> = {
  coop: 'Co.op Online',
  go: 'Siêu thị GO!',
};

// Bản đồ tra cứu nhanh tên chuẩn hóa (VI có dấu, phương ngữ, EN) -> CatalogIngredient
const EXACT_NAME_TO_CATALOG = new Map<string, CatalogIngredient>();
const ASCII_NAME_TO_CATALOG = new Map<string, CatalogIngredient>();

for (const item of INGREDIENT_CATALOG) {
  const allNames = [item.name_vi, item.name_en, ...item.aliases_vi, ...item.aliases_en];
  for (const raw of allNames) {
    const lc = normalizeVietnameseText(raw);
    if (!EXACT_NAME_TO_CATALOG.has(lc)) {
      EXACT_NAME_TO_CATALOG.set(lc, item);
    }
    const ascii = toAsciiSearchKey(raw);
    if (ascii.length > 2 && ascii !== 'bo' && ascii !== 'ca' && !ASCII_NAME_TO_CATALOG.has(ascii)) {
      ASCII_NAME_TO_CATALOG.set(ascii, item);
    }
  }
}

function canonicalizeRegionalFoodPhrase(input: string): string {
  return normalizeVietnameseText(input)
    .replace(/\bthịt lợn\b/g, 'thịt heo')
    .replace(/\blợn\b/g, 'heo')
    .replace(/\bbằm\b/g, 'xay')
    .replace(/\bbăm\b/g, 'xay')
    .replace(/\bmướp đắng\b/g, 'khổ qua')
    .replace(/\blạc\b/g, 'đậu phộng')
    .replace(/\bvừng\b/g, 'mè')
    .replace(/\brau mùi\b/g, 'ngò rí')
    .replace(/\bdứa\b/g, 'thơm')
    .replace(/\bdưa chuột\b/g, 'dưa leo');
}

export function matchIngredientNameToCatalog(rawName: string): CatalogIngredient | undefined {
  if (!rawName) return undefined;
  const byKey = getCatalogIngredient(rawName);
  if (byKey) return byKey;

  const lc = normalizeVietnameseText(rawName);
  const direct = EXACT_NAME_TO_CATALOG.get(lc);
  if (direct) return direct;

  const canonicalVi = canonicalizeRegionalFoodPhrase(lc);
  const byCanonical = EXACT_NAME_TO_CATALOG.get(canonicalVi);
  if (byCanonical) return byCanonical;

  const ascii = toAsciiSearchKey(canonicalVi);
  const byAscii = ASCII_NAME_TO_CATALOG.get(ascii);
  if (byAscii) return byAscii;

  let bestMatch: CatalogIngredient | undefined;
  let bestLen = 0;
  for (const [key, cat] of EXACT_NAME_TO_CATALOG.entries()) {
    if (
      key.length >= 4 &&
      (lc.includes(key) || canonicalVi.includes(key)) &&
      key.length > bestLen
    ) {
      bestMatch = cat;
      bestLen = key.length;
    }
  }
  return bestMatch;
}

// ============================================================================
// NẠP KHO GIÁ THẬT 3.621 SẢN PHẨM CO.OP & GO! (TỪ SUPABASE HOẶC 002_store_prices.sql)
// ============================================================================
let localSqlPriceCache: StorePriceRow[] | null = null;

function parseLocalStorePricesSql(): StorePriceRow[] {
  if (localSqlPriceCache) return localSqlPriceCache;

  const candidates = [
    path.resolve(process.cwd(), 'supabase/migrations/002_store_prices.sql'),
    path.resolve(process.cwd(), 'docs/prices/seed_prices.sql'),
    // App nằm trong FE/, còn supabase/ và docs/ ở gốc repo
    path.resolve(process.cwd(), '../supabase/migrations/002_store_prices.sql'),
    path.resolve(process.cwd(), '../docs/prices/seed_prices.sql'),
  ];

  const sqlPath = candidates.find((p) => fs.existsSync(p));
  if (!sqlPath) {
    localSqlPriceCache = [];
    return localSqlPriceCache;
  }

  const content = fs.readFileSync(sqlPath, 'utf8');
  const rows: StorePriceRow[] = [];
  // Parse các dòng tuple: ('coop', 'Tên sp', 'category', 'g', 1000.0, 142000, 'https://...', '...')
  const tupleRegex =
    /\('(coop|go)',\s*'((?:''|[^'])*)',\s*'([^']+)',\s*(NULL|'[^']*'),\s*(NULL|[0-9.]+),\s*([0-9]+),\s*(NULL|'[^']*')/g;

  let id = 1;
  let match: RegExpExecArray | null;
  while ((match = tupleRegex.exec(content)) !== null) {
    const store = match[1] as Store;
    const name = match[2].replace(/''/g, "'");
    const category = match[3];
    const unit = match[4] === 'NULL' ? null : match[4].slice(1, -1);
    const quantity = match[5] === 'NULL' ? null : Number(match[5]);
    const priceVnd = Number(match[6]);
    const url = match[7] === 'NULL' ? null : match[7].slice(1, -1);
    const pricePerUnit = quantity && quantity > 0 ? priceVnd / quantity : null;

    rows.push({
      id: id++,
      store,
      name,
      category,
      unit,
      quantity,
      price_vnd: priceVnd,
      price_per_unit: pricePerUnit,
      url,
    });
  }

  localSqlPriceCache = rows;
  return rows;
}

export async function getActiveStorePriceRows(): Promise<StorePriceRow[]> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const dbRows = await loadStorePrices(admin);
      if (dbRows.length > 0) return dbRows;
    } catch {
      // Fallback xuống bản parse trực tiếp 002_store_prices.sql
    }
  }
  return parseLocalStorePricesSql();
}

export function getSyncStorePriceRows(): StorePriceRow[] {
  return parseLocalStorePricesSql();
}

type MatchedProductResult = ReturnType<typeof matchProduct>;
const productMatchMemo = new WeakMap<StorePriceRow[], Map<string, MatchedProductResult>>();
const unitEstimateMemo = new WeakMap<StorePriceRow[], Map<string, number>>();

function getCachedProductMatch(
  nameVi: string,
  store: Store,
  unit: BaseUnit,
  storeRows: StorePriceRow[],
): MatchedProductResult {
  let map = productMatchMemo.get(storeRows);
  if (!map) {
    map = new Map();
    productMatchMemo.set(storeRows, map);
  }
  const cacheKey = `${nameVi}|${store}|${unit}`;
  if (map.has(cacheKey)) {
    return map.get(cacheKey)!;
  }
  // Khớp 4 tham số giống hệt scripts/seed-prices.ts để đồng nhất 100% với bảng ingredient_prices!
  const matched = matchProduct(nameVi, store, unit, storeRows);
  map.set(cacheKey, matched);
  return matched;
}

const DEFAULT_FALLBACK_PRICE_PER_UNIT: Record<BaseUnit, number> = {
  g: 120,
  ml: 60,
  'cái': 4000,
};

function getCachedEstimateCost(
  qty: number,
  unit: BaseUnit,
  storeRows: StorePriceRow[],
  category: string | null,
  store?: Store,
): number {
  let map = unitEstimateMemo.get(storeRows);
  if (!map) {
    map = new Map();
    unitEstimateMemo.set(storeRows, map);
  }
  const key = `${category ?? ''}|${store ?? ''}|${unit}`;
  let perUnit = map.get(key);
  if (perUnit === undefined) {
    // Khớp chính xác 100% từng phép toán trung vị trong estimateCost() của lib/payments/prices.ts
    perUnit = DEFAULT_FALLBACK_PRICE_PER_UNIT[unit];
    if (category) {
      const samples = storeRows
        .filter(
          (r) =>
            r.category === category &&
            (!store || r.store === store) &&
            r.price_per_unit != null &&
            r.unit != null &&
            toBaseUnit(1, r.unit).unit === unit,
        )
        .map((r) => Number(r.price_per_unit) / toBaseUnit(1, r.unit).qty)
        .sort((a, b) => a - b);
      if (samples.length) {
        perUnit = samples[Math.floor(samples.length / 2)];
      }
    }
    map.set(key, perUnit);
  }
  return Math.max(1000, Math.ceil((qty * perUnit) / 1000) * 1000);
}

/**
 * Hàm chuẩn Contract mục 6.4 PROJECT.md (được gọi bởi lib/payments/cart.ts của Dũng khi thiếu sản phẩm khớp):
 * Ước tính chi phí theo trung vị nhóm sản phẩm thật trong `store_prices` (Co.op + GO!).
 */
export async function estimateIngredientCost(
  ingredientId: string,
  qty: number,
  unit: string,
  store?: string,
): Promise<number> {
  const rows = await getActiveStorePriceRows();
  const validStore: Store | undefined =
    store === 'coop' || store === 'go' ? store : undefined;

  let category: string | null = null;

  if (ingredientId.startsWith('name:')) {
    const rawKey = ingredientId.slice(5);
    const catMatch = matchIngredientNameToCatalog(rawKey);
    if (catMatch) {
      category = catMatch.category;
    } else {
      const counts = new Map<string, number>();
      for (const r of rows) {
        if (` ${normalizeName(r.name)} `.includes(` ${rawKey} `)) {
          counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
        }
      }
      category = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    }
  } else {
    const catMatch = matchIngredientNameToCatalog(ingredientId);
    if (catMatch) {
      category = catMatch.category;
    } else if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const admin = createAdminClient();
        const { data } = await admin
          .from('ingredients')
          .select('category')
          .eq('id', ingredientId)
          .maybeSingle();
        category = data?.category ?? null;
      } catch {
        category = null;
      }
    }
  }

  const base = toBaseUnit(qty, unit);
  return estimateCost(base.qty, base.unit, rows, { category, store: validStore });
}

export interface ConsolidatedBasketResult {
  store: Store;
  items: CartItem[];
  total_vnd: number;
  store_totals: Record<Store, number>;
  pantry_saved_items: string[];
  utilization_pct: number;
}

/**
 * ĐỘNG CƠ GỘP CHÉO NGUYÊN LIỆU XUYÊN TUẦN DỰA TRÊN ĐÚNG THUẬT TOÁN `lib/payments/cart.ts` CỦA DŨNG
 * VÀ KHO 3.621 GIÁ THẬT CO.OP + GO!:
 * - Cộng dồn định lượng theo `normalizeName(name) | baseUnit` qua toàn bộ các bữa.
 * - Đánh dấu `in_pantry: true` cho các món có sẵn ở nhà (không cộng vào `total_vnd`).
 * - Áp dụng cùng hàm `matchProduct(..., score >= 2.5)` và `estimateCost` của Dũng.
 * -> Đảm bảo `plan.est_cost_vnd` và `/api/cart/from-plan` đồng nhất toán học 100%!
 */
export function consolidateWeeklyBasket(
  meals: { recipe_id: string; servings: number }[],
  pantryItems: string[] = [],
  preferredStore?: Store,
  locale: Locale = 'vi',
  recipesOverride?: Map<string, BilingualRecipe>,
  storeRowsOverride?: StorePriceRow[],
): ConsolidatedBasketResult {
  const storeRows = storeRowsOverride ?? getSyncStorePriceRows();

  // Mở rộng pantry sang cả tên chuẩn tiếng Việt để nếu user nhập tiếng Anh ("Vegetable cooking oil") vẫn khớp!
  const expandedPantryNorms = new Set<string>();
  for (const raw of pantryItems) {
    const n = normalizeName(raw);
    if (n) expandedPantryNorms.add(n);
    const cat = matchIngredientNameToCatalog(raw);
    if (cat) expandedPantryNorms.add(cat.name_norm);
  }
  const pantryList = Array.from(expandedPantryNorms);

  interface AggregatedNeed {
    key: string;
    nameVi: string;
    nameEn: string;
    ingredientId: string;
    category: string | null;
    qty: number;
    unit: BaseUnit;
  }

  const needs = new Map<string, AggregatedNeed>();

  for (const meal of meals) {
    const recipe = recipesOverride?.get(meal.recipe_id) ?? findRecipeInMemory(meal.recipe_id);
    if (!recipe) continue;

    const factor = meal.servings / (recipe.base_servings || 2);

    for (const ing of recipe.ingredients) {
      const cat =
        (ing.ingredient_id ? getCatalogIngredient(ing.ingredient_id) : undefined) ??
        matchIngredientNameToCatalog(ing.name_vi ?? ing.name) ??
        (ing.name_en ? matchIngredientNameToCatalog(ing.name_en) : undefined);

      const canonicalVi = cat ? cat.name_vi : (ing.name_vi ?? ing.name);
      const canonicalEn = cat ? cat.name_en : (ing.name_en ?? ing.name);
      const rawUnit = cat ? cat.base_unit : ing.unit;
      // Dùng cùng hàm scaleIngredientQuantity như getRecipe() để tổng khối lượng khớp 100% với lib/payments/cart.ts!
      const scaledQty = scaleIngredientQuantity(ing.qty, rawUnit, factor);
      const base = toBaseUnit(scaledQty, rawUnit);
      const norm = normalizeName(canonicalVi);
      const key = `${norm}|${base.unit}`;

      const cur = needs.get(key);
      if (cur) {
        cur.qty += base.qty;
      } else {
        needs.set(key, {
          key,
          nameVi: canonicalVi,
          nameEn: canonicalEn,
          ingredientId: cat ? cat.id : `name:${norm}`,
          category: cat ? cat.category : null,
          qty: base.qty,
          unit: base.unit,
        });
      }
    }
  }

  const byStore: Record<Store, CartItem[]> = { coop: [], go: [] };
  const pantrySavedSet = new Set<string>();
  let weightedUtilSum = 0;
  let weightedCostSum = 0;

  for (const n of needs.values()) {
    const norm = normalizeName(n.nameVi);
    const inPantry = pantryList.some(
      (p) => norm === p || norm.startsWith(p + ' ') || p.startsWith(norm + ' '),
    );
    if (inPantry) {
      pantrySavedSet.add(locale === 'en' ? n.nameEn : n.nameVi);
    }

    const needQty = Math.round(n.qty * 10) / 10;
    const displayName = locale === 'en' ? n.nameEn : n.nameVi;

    for (const store of STORES) {
      const match = getCachedProductMatch(n.nameVi, store, n.unit, storeRows);
      const baseItem = {
        ingredient_id: n.ingredientId,
        name: displayName,
        need_qty: needQty,
        need_unit: n.unit,
        store,
        ...(inPantry ? { in_pantry: true } : {}),
      };

      if (match && match.score >= 2.5) {
        const packs = unitsCompatible(n.unit, match.pack.unit)
          ? Math.max(1, Math.ceil(n.qty / match.pack.qty - 1e-9))
          : 1;
        const lineTotal = packs * match.row.price_vnd;

        if (!inPantry && store === (preferredStore ?? 'coop')) {
          const util = unitsCompatible(n.unit, match.pack.unit)
            ? Math.min(100, Math.round((n.qty / (packs * match.pack.qty)) * 100))
            : 85;
          weightedUtilSum += util * lineTotal;
          weightedCostSum += lineTotal;
        }

        byStore[store].push({
          ...baseItem,
          product_name:
            locale === 'en' ? `${n.nameEn} — ${match.row.name}` : match.row.name,
          pack_qty: match.pack.qty,
          pack_unit: match.pack.unit,
          packs,
          unit_price_vnd: match.row.price_vnd,
          line_total_vnd: lineTotal,
          url: match.row.url ?? undefined,
        });
      } else {
        const est = getCachedEstimateCost(n.qty, n.unit, storeRows, n.category, store);
        if (!inPantry && store === (preferredStore ?? 'coop')) {
          weightedUtilSum += 90 * est;
          weightedCostSum += est;
        }
        byStore[store].push({
          ...baseItem,
          product_name:
            locale === 'en' ? `${n.nameEn} (estimated)` : `${n.nameVi} (giá ước tính)`,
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

  const calcTotal = (items: CartItem[]) =>
    items.reduce((sum, i) => sum + (i.in_pantry ? 0 : i.line_total_vnd), 0);

  const store_totals: Record<Store, number> = {
    coop: calcTotal(byStore.coop),
    go: calcTotal(byStore.go),
  };

  const chosenStore: Store =
    preferredStore ?? (store_totals.go < store_totals.coop ? 'go' : 'coop');

  const sortedItems = byStore[chosenStore].sort(
    (a, b) => Number(Boolean(a.in_pantry)) - Number(Boolean(b.in_pantry)) || b.line_total_vnd - a.line_total_vnd,
  );

  const utilization_pct =
    weightedCostSum > 0 ? Math.round(weightedUtilSum / weightedCostSum) : 92;

  return {
    store: chosenStore,
    items: sortedItems,
    total_vnd: store_totals[chosenStore],
    store_totals,
    pantry_saved_items: Array.from(pantrySavedSet),
    utilization_pct,
  };
}

export async function buildCartFromPlan(
  plan: WeeklyPlan,
  pantryItems: string[] = [],
  store?: Store,
  locale: Locale = 'vi',
  recipesOverride?: Map<string, BilingualRecipe>,
): Promise<Cart> {
  const storeRows = await getActiveStorePriceRows();
  const res = consolidateWeeklyBasket(
    plan.meals,
    pantryItems,
    store,
    locale,
    recipesOverride,
    storeRows,
  );
  return {
    plan_id: plan.plan_id,
    store: res.store,
    items: res.items,
    total_vnd: res.total_vnd,
    store_totals: res.store_totals,
  };
}
