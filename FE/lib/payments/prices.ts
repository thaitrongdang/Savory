import type { SupabaseClient } from '@supabase/supabase-js';
import type { Store } from '@/lib/contract';

/** Một dòng của bảng thô `store_prices` (nạp từ docs/prices/seed_prices.sql). */
export type StorePriceRow = {
  id: number;
  store: Store;
  name: string;
  category: string;
  unit: string | null;
  quantity: number | null;
  price_vnd: number;
  price_per_unit: number | null;
  url: string | null;
};

export type BaseUnit = 'g' | 'ml' | 'cái';

/** Bỏ dấu, chữ thường, bỏ ký tự đặc biệt: "Thịt Heo Xay" → "thit heo xay". */
export function normalizeName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Quy về đơn vị gốc g / ml / cái. Muỗng, chén quy gần đúng; đơn vị đóng gói/đếm (miếng, hộp, vỉ, củ...) → cái. */
export function toBaseUnit(qty: number, unit: string | null | undefined): { qty: number; unit: BaseUnit } {
  const u = normalizeName(unit ?? 'g');
  switch (u) {
    case 'g':
    case 'gr':
    case 'gram':
      return { qty, unit: 'g' };
    case 'kg':
      return { qty: qty * 1000, unit: 'g' };
    case 'ml':
      return { qty, unit: 'ml' };
    case 'l':
    case 'lit':
      return { qty: qty * 1000, unit: 'ml' };
    case 'muong canh':
    case 'tbsp':
      return { qty: qty * 15, unit: 'ml' };
    case 'muong ca phe':
    case 'muong':
    case 'tsp':
      return { qty: qty * 5, unit: 'ml' };
    case 'chen':
    case 'bat':
      return { qty: qty * 200, unit: 'ml' };
    default:
      return { qty, unit: 'cái' };
  }
}

/**
 * Quy cách gói của một sản phẩm. Hàng đếm theo hộp/vỉ/giỏ mà tên ghi số lượng
 * ("Trứng vịt vỉ 10 trứng", "... 10T", "hộp 6 quả") → đổi ra số cái.
 */
export function packOf(row: Pick<StorePriceRow, 'name' | 'unit' | 'quantity'>): { qty: number; unit: BaseUnit } {
  const base = toBaseUnit(Number(row.quantity), row.unit);
  if (base.unit === 'cái' && base.qty <= 1) {
    const m = normalizeName(row.name).match(/(\d+)\s*(qua|trung|trai|cai|t)\b/);
    if (m) return { qty: Number(m[1]), unit: 'cái' };
  }
  return base;
}

/** g và ml coi như tương đương (1 ml ≈ 1 g) để tính số gói; 'cái' chỉ khớp 'cái'. */
export function unitsCompatible(a: BaseUnit, b: BaseUnit) {
  if (a === b) return true;
  return a !== 'cái' && b !== 'cái';
}

// ---------- Nạp & cache store_prices ----------

let cache: { at: number; rows: StorePriceRow[] } | null = null;
const TTL_MS = 10 * 60_000;

export async function loadStorePrices(admin: SupabaseClient): Promise<StorePriceRow[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const rows: StorePriceRow[] = [];
  const PAGE = 1000; // PostgREST trả tối đa 1000 dòng mỗi lần
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from('store_prices')
      .select('id, store, name, category, unit, quantity, price_vnd, price_per_unit, url')
      .in('store', ['coop', 'go'])
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Không đọc được store_prices: ${error.message}`);
    rows.push(...((data ?? []) as StorePriceRow[]));
    if (!data || data.length < PAGE) break;
  }
  cache = { at: Date.now(), rows };
  return rows;
}

// ---------- Ghép tên nguyên liệu ↔ sản phẩm ----------

export type ProductMatch = {
  row: StorePriceRow;
  score: number;
  pack: { qty: number; unit: BaseUnit };
};

/** Từ đứng trước tên nguyên liệu mà vẫn là hàng tươi: "Thịt ba rọi heo", "Má đùi gà". */
const GENERIC_PREFIX = new Set(['thit', 'ca', 'rau', 'trai', 'cu', 'qua', 'hat', 'la', 'bot', 'ma', 'canh']);
/** Từ cho thấy đồ đã chế biến (không phải nguyên liệu tươi). */
const PROCESSED = ['nuong', 'uop', 'say', 'chien', 'phi', 'sot', 'xot', 'mat ong', 'chua ngot', 'xe soi', 'dong hop', 'ngam', 'rim', 'snack', 'don thit', 'tam bot', 'toi ot'];
/** Đồng nghĩa tối thiểu; mapping đầy đủ do Đăng làm ở bảng ingredients. */
const SYNONYMS: Record<string, string[]> = { 'gia do': ['gia song'], 'thit lon': ['thit heo'] };

/**
 * Tìm sản phẩm khớp nhất cho một nguyên liệu tại một siêu thị.
 * Điểm: tên sản phẩm bắt đầu bằng tên nguyên liệu (3) > có từ chung chung đứng trước (2);
 * +1 khi đơn vị tương thích; −0,15 mỗi từ thừa; −1,5 nếu là đồ chế biến; −0,5 nếu gói quá to so với nhu cầu.
 * Trong nhóm điểm gần bằng nhau (lệch ≤ 0,3), chọn nơi tổng tiền mua thực tế rẻ nhất.
 */
export function matchProduct(
  ingredientName: string,
  store: Store,
  needUnit: BaseUnit,
  rows: StorePriceRow[],
  needQty?: number,
): ProductMatch | null {
  const n = normalizeName(ingredientName);
  if (!n) return null;
  const names = [n, ...(SYNONYMS[n] ?? [])];
  const candidates: (ProductMatch & { cost: number })[] = [];

  for (const row of rows) {
    if (row.store !== store || !row.quantity || row.quantity <= 0) continue;
    const pack = packOf(row);
    if (pack.unit !== 'cái' && pack.qty < 20) continue; // gói gia vị lẻ vài gram: bỏ
    const p = normalizeName(row.name);
    const pTokens = p.split(' ');

    let score = -Infinity;
    for (const name of names) {
      const nTokens = name.split(' ').length;
      let s: number;
      if (p === name || p.startsWith(name + ' ')) s = 3;
      else if (GENERIC_PREFIX.has(pTokens[0]) && p.slice(pTokens[0].length + 1).startsWith(name + ' ')) s = 2;
      else continue;
      s -= Math.max(0, pTokens.length - nTokens) * 0.15;
      if (PROCESSED.some((w) => ` ${p} `.includes(` ${w} `) && !` ${name} `.includes(` ${w} `))) s -= 1.5;
      score = Math.max(score, s);
    }
    if (score === -Infinity) continue;

    const compatible = unitsCompatible(needUnit, pack.unit);
    if (compatible) score += 1;
    let cost = row.price_vnd;
    if (needQty && compatible) {
      const packs = Math.max(1, Math.ceil(needQty / pack.qty - 1e-9));
      cost = packs * row.price_vnd;
      if (pack.qty > needQty * 4) score -= 0.5;
    }
    candidates.push({ row, score, pack, cost });
  }
  if (!candidates.length) return null;
  const top = Math.max(...candidates.map((c) => c.score));
  const near = candidates.filter((c) => c.score >= top - 0.3).sort((a, b) => a.cost - b.cost);
  const { row, score, pack } = near[0];
  return { row, score, pack };
}

// ---------- Giá ước tính ----------

/** Giá mặc định khi không có dữ liệu (đ / g, đ / ml, đ / cái). */
const DEFAULT_PRICE_PER_UNIT: Record<BaseUnit, number> = { g: 120, ml: 60, 'cái': 4000 };

/**
 * Ước tính chi phí theo trung vị giá/đơn vị của nhóm (`category`) trong store_prices;
 * không có nhóm thì dùng giá mặc định. Kết quả làm tròn lên 1.000đ.
 */
export function estimateCost(
  qty: number,
  unit: BaseUnit,
  rows: StorePriceRow[],
  { category, store }: { category?: string | null; store?: Store } = {},
): number {
  let perUnit = DEFAULT_PRICE_PER_UNIT[unit];
  if (category) {
    const samples = rows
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
    if (samples.length) perUnit = samples[Math.floor(samples.length / 2)];
  }
  return Math.max(1000, Math.ceil((qty * perUnit) / 1000) * 1000);
}

/**
 * Ước tính chi phí một nguyên liệu khi không ghép được sản phẩm siêu thị.
 * `ingredientId` dạng 'name:<tên chuẩn hoá>' (chưa có trong bảng ingredients) → suy nhóm từ tên sản phẩm gần giống.
 */
export async function estimateIngredientCostFromPrices(
  admin: SupabaseClient,
  ingredientId: string,
  qty: number,
  unit: string,
  store?: Store,
): Promise<number> {
  const rows = await loadStorePrices(admin);
  let category: string | null = null;
  if (ingredientId.startsWith('name:')) {
    const n = ingredientId.slice(5);
    const counts = new Map<string, number>();
    for (const r of rows) {
      if (` ${normalizeName(r.name)} `.includes(` ${n} `)) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    category = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  } else {
    const { data } = await admin.from('ingredients').select('category').eq('id', ingredientId).maybeSingle();
    category = (data?.category as string | null) ?? null;
  }
  const base = toBaseUnit(qty, unit);
  return estimateCost(base.qty, base.unit, rows, { category, store });
}
