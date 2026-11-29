/**
 * Map bảng thô `store_prices` (Co.op + GO!) → `ingredient_prices` theo contract.
 *
 * Chạy (PowerShell, ở gốc repo, cần .env.local có NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY):
 *   npx tsx --env-file=.env.local scripts/seed-prices.ts            # ghi vào DB
 *   npx tsx --env-file=.env.local scripts/seed-prices.ts --dry-run  # chỉ xuất báo cáo
 *
 * Báo cáo: scripts/out/price-mapping.csv (gửi Đăng duyệt các dòng ghép sai).
 * Chạy lại an toàn: upsert theo (ingredient_id, store).
 * Cần bảng `ingredients` đã có dữ liệu (Đăng seed bằng scripts/seed-recipes.ts).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadStorePrices, matchProduct, toBaseUnit } from '@/lib/payments/prices';
import { STORES } from '@/lib/contract';

const MIN_SCORE = 2.5; // dưới ngưỡng coi như không khớp → giỏ hàng dùng giá ước tính

type IngredientRow = { id: string; name: string; name_norm: string; unit: string; category: string | null };

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const admin = createAdminClient();

  const ingredients: IngredientRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from('ingredients')
      .select('id, name, name_norm, unit, category')
      .order('name_norm')
      .range(from, from + 999);
    if (error) throw error;
    ingredients.push(...(data as IngredientRow[]));
    if (!data || data.length < 1000) break;
  }
  const rows = await loadStorePrices(admin);
  console.log(`Nguyên liệu: ${ingredients.length} · sản phẩm siêu thị: ${rows.length}`);
  if (!ingredients.length) {
    console.log('Bảng ingredients đang trống — chờ Đăng seed công thức rồi chạy lại.');
    return;
  }

  const report: string[] = ['ingredient,store,product_name,pack_qty,pack_unit,price_vnd,score,url'];
  const upserts: Record<string, unknown>[] = [];
  const categoryFill: { id: string; category: string }[] = [];
  let unmatched = 0;

  for (const ing of ingredients) {
    const needUnit = toBaseUnit(1, ing.unit).unit;
    let filled = !!ing.category;
    for (const store of STORES) {
      const m = matchProduct(ing.name, store, needUnit, rows);
      if (!m || m.score < MIN_SCORE) {
        unmatched++;
        report.push(csv([ing.name, store, '', '', '', '', m ? m.score.toFixed(2) : '0', '']));
        continue;
      }
      upserts.push({
        ingredient_id: ing.id,
        store,
        product_name: m.row.name,
        pack_qty: m.pack.qty,
        pack_unit: m.pack.unit,
        price_vnd: m.row.price_vnd,
        url: m.row.url,
        is_estimate: false,
        fetched_at: new Date().toISOString(),
      });
      if (!filled) {
        categoryFill.push({ id: ing.id, category: m.row.category });
        filled = true;
      }
      report.push(
        csv([ing.name, store, m.row.name, m.pack.qty, m.pack.unit, m.row.price_vnd, m.score.toFixed(2), m.row.url ?? '']),
      );
    }
  }

  const outDir = join(process.cwd(), 'scripts', 'out');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'price-mapping.csv'), '﻿' + report.join('\n'), 'utf8');
  console.log(`Ghép được ${upserts.length} cặp (nguyên liệu × siêu thị), thiếu ${unmatched}.`);
  console.log('Báo cáo: scripts/out/price-mapping.csv');

  if (dryRun) {
    console.log('--dry-run: không ghi DB.');
    return;
  }
  // Xoá sạch các dòng mapping cũ từng bị khớp nhầm (hiện điểm < 2.5) trước khi nạp bộ chuẩn mới
  const { error: delErr } = await admin.from('ingredient_prices').delete().in('store', ['coop', 'go']);
  if (delErr) throw delErr;

  for (let i = 0; i < upserts.length; i += 500) {
    const { error } = await admin
      .from('ingredient_prices')
      .upsert(upserts.slice(i, i + 500), { onConflict: 'ingredient_id,store' });
    if (error) throw error;
  }
  for (const c of categoryFill) {
    await admin.from('ingredients').update({ category: c.category }).eq('id', c.id).is('category', null);
  }
  console.log(`Đã ghi ingredient_prices; điền category cho ${categoryFill.length} nguyên liệu.`);
}

function csv(cells: (string | number)[]) {
  return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
