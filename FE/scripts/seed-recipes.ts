/**
 * Seed từ điển nguyên liệu (`ingredients`), kho ~266 công thức song ngữ (`recipes` + 1536-dim OpenAI vector),
 * và bảng định lượng (`recipe_ingredients`) theo chuẩn UUID của `001_init.sql` + `003_ai_rag.sql`.
 *
 * Cách chạy:
 *   npx tsx scripts/seed-recipes.ts --dry-run                 # Kiểm tra schema, độ phủ giá siêu thị (không ghi DB)
 *   npx tsx --env-file=.env.local scripts/seed-recipes.ts     # Ghi vào Supabase (idempotent upsert)
 *
 * Yêu cầu môi trường (khi không dùng --dry-run):
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 *   - OPENAI_API_KEY (khuyến nghị để sinh vector thật `text-embedding-3-small`; nếu thiếu sẽ báo lỗi trừ khi có --allow-deterministic-embeddings)
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createAdminClient } from '@/lib/supabase/admin';
import { matchProduct, toBaseUnit } from '@/lib/payments/prices';
import { STORES } from '@/lib/contract';
import { INGREDIENT_CATALOG } from '@/lib/ai/dietary-catalog';
import { SEED_RECIPES } from '@/lib/ai/seed-corpus';
import { BilingualRecipeSchema } from '@/lib/ai/schemas';
import { buildRecipeEmbeddingText, embedTexts } from '@/lib/ai/embed';
import { getSyncStorePriceRows } from '@/lib/ai/cost';
import { generateWeeklyPlan } from '@/lib/ai/plan';
import { getRecipe } from '@/lib/ai/recipe';
import { isValidUuid } from '@/lib/ai/uuid';

const MIN_PRICE_MATCH_SCORE = 2.5;

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const allowDeterministic = process.argv.includes('--allow-deterministic-embeddings');

  console.log(
    `[seed-recipes] Bắt đầu kiểm tra ${INGREDIENT_CATALOG.length} nguyên liệu & ${SEED_RECIPES.length} công thức...`,
  );

  // 1. Validate Ingredient Catalog UUIDs & unique name_norm
  const seenIds = new Set<string>();
  const seenNorms = new Set<string>();
  for (const item of INGREDIENT_CATALOG) {
    if (!isValidUuid(item.id)) {
      throw new Error(`Nguyên liệu "${item.slug}" có ID không phải UUID hợp lệ: ${item.id}`);
    }
    if (seenIds.has(item.id)) {
      throw new Error(`Trùng lặp ingredient UUID: ${item.id} (${item.slug})`);
    }
    if (seenNorms.has(item.name_norm)) {
      throw new Error(`Trùng lặp ingredients.name_norm "${item.name_norm}" (${item.slug})`);
    }
    seenIds.add(item.id);
    seenNorms.add(item.name_norm);
  }

  // 2. Validate Seed Recipes via Zod v4 + UUID integrity
  const seenRecipeIds = new Set<string>();
  const catalogById = new Map(INGREDIENT_CATALOG.map((item) => [item.id, item]));
  let totalIngredientLinks = 0;

  for (const recipe of SEED_RECIPES) {
    const parsed = BilingualRecipeSchema.safeParse(recipe);
    if (!parsed.success) {
      throw new Error(`Công thức "${recipe.name}" lỗi schema: ${parsed.error.message}`);
    }
    if (!isValidUuid(recipe.id)) {
      throw new Error(`Công thức "${recipe.name}" có ID không phải UUID: ${recipe.id}`);
    }
    if (seenRecipeIds.has(recipe.id)) {
      throw new Error(`Trùng lặp recipe UUID: ${recipe.id} (${recipe.name})`);
    }
    seenRecipeIds.add(recipe.id);

    const perRecipeIngIds = new Set<string>();
    for (const ing of recipe.ingredients) {
      if (!ing.ingredient_id || !catalogById.has(ing.ingredient_id)) {
        throw new Error(
          `Công thức "${recipe.name}" tham chiếu nguyên liệu chưa có trong catalog: ${ing.name} (${ing.ingredient_id})`,
        );
      }
      if (perRecipeIngIds.has(ing.ingredient_id)) {
        throw new Error(`Công thức "${recipe.name}" lặp lại nguyên liệu ${ing.name} (${ing.ingredient_id})`);
      }
      perRecipeIngIds.add(ing.ingredient_id);
      totalIngredientLinks++;
    }
  }

  // 3. Kiểm tra độ phủ khớp giá thực tế với 3,621 sản phẩm Co.op & GO! (`002_store_prices.sql`)
  const localPrices = getSyncStorePriceRows();
  let matchedPairs = 0;
  let totalPairs = 0;
  const usedIngIds = new Set<string>();
  for (const r of SEED_RECIPES) {
    for (const ing of r.ingredients) {
      if (ing.ingredient_id) usedIngIds.add(ing.ingredient_id);
    }
  }

  const unmatchedIngredients: string[] = [];
  for (const id of usedIngIds) {
    const item = catalogById.get(id)!;
    const baseUnit = toBaseUnit(1, item.base_unit).unit;
    let matchedAnyStore = false;
    for (const store of STORES) {
      totalPairs++;
      const m = matchProduct(item.name_vi, store, baseUnit, localPrices);
      if (m && m.score >= MIN_PRICE_MATCH_SCORE) {
        matchedPairs++;
        matchedAnyStore = true;
      }
    }
    if (!matchedAnyStore) {
      unmatchedIngredients.push(`${item.name_vi} (${item.base_unit})`);
    }
  }

  console.log(
    `[seed-recipes] Hợp lệ 100%: ${SEED_RECIPES.length} công thức · ${usedIngIds.size}/${INGREDIENT_CATALOG.length} nguyên liệu được sử dụng · ${totalIngredientLinks} dòng định lượng.`,
  );
  if (localPrices.length > 0) {
    const pct = ((matchedPairs / Math.max(1, totalPairs)) * 100).toFixed(1);
    console.log(
      `[seed-recipes] Độ phủ khớp siêu thị Co.op & GO! (score >= ${MIN_PRICE_MATCH_SCORE}): ${matchedPairs}/${totalPairs} cặp (${pct}%).`,
    );
    if (unmatchedIngredients.length > 0) {
      console.log(
        `[seed-recipes] Nguyên liệu dùng giá ước tính trung vị nhóm (${unmatchedIngredients.length}): ${unmatchedIngredients.join(', ')}`,
      );
    }
  }

  if (process.argv.includes('--write-mocks')) {
    const mockPlan = await generateWeeklyPlan(
      '00000000-0000-4000-8000-000000000001',
      {
        household_size: 2.5,
        adults: 2,
        kids: 1,
        diet: 'none',
        cuisines: ['viet_nam'],
        cuisine_subregions: ['Miền Nam'],
        allergies: ['tôm'],
        dislikes: [],
        pantry_items: ['Muối', 'Đường', 'Nước mắm', 'Gạo'],
        meals: ['breakfast', 'lunch', 'dinner'],
        days: [1, 2, 3, 4, 5, 6, 7],
        equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
        cook_time_max_min: 30,
        weekly_budget_vnd: 600000,
        goal: 'maintain',
      },
      600000,
      'vi',
      { skipWebSearch: true },
    );
    mockPlan.plan_id = '11111111-1111-4111-8111-111111111111';
    mockPlan.week_start = '2026-11-30';

    const dinnerMeal = mockPlan.meals.find((m) => m.meal === 'dinner') ?? mockPlan.meals[0];
    const mockRecipe = await getRecipe(dinnerMeal.recipe_id, dinnerMeal.servings, 'vi');

    const mocksDir = join(process.cwd(), 'lib', 'mocks');
    writeFileSync(join(mocksDir, 'plan.json'), JSON.stringify(mockPlan, null, 2) + '\n', 'utf8');
    writeFileSync(join(mocksDir, 'recipe.json'), JSON.stringify(mockRecipe, null, 2) + '\n', 'utf8');
    console.log(
      `[seed-recipes] Đã ghi lib/mocks/plan.json (${mockPlan.meals.length} bữa, ${mockPlan.est_cost_vnd.toLocaleString('en-US')}đ) & lib/mocks/recipe.json (${mockRecipe.name}).`,
    );
  }

  if (dryRun) {
    console.log('[seed-recipes] --dry-run hoàn tất thành công (không ghi DB).');
    return;
  }

  if (!process.env.OPENAI_API_KEY?.trim() && !allowDeterministic) {
    throw new Error(
      'Thiếu OPENAI_API_KEY trong .env.local. Hãy thêm OPENAI_API_KEY để sinh vector nhúng 1536 chiều chuẩn cho pgvector (hoặc truyền --allow-deterministic-embeddings khi test cục bộ).',
    );
  }

  const admin = createAdminClient();

  // 4. Upsert bảng `ingredients`
  const ingredientRows = INGREDIENT_CATALOG.map((item) => ({
    id: item.id,
    name: item.name_vi,
    name_norm: item.name_norm,
    unit: item.base_unit,
    category: item.category,
  }));

  for (let i = 0; i < ingredientRows.length; i += 200) {
    const chunk = ingredientRows.slice(i, i + 200);
    const { error } = await admin.from('ingredients').upsert(chunk, { onConflict: 'id' });
    if (error) throw new Error(`Lỗi upsert bảng ingredients: ${error.message}`);
  }
  console.log(`[seed-recipes] Đã upsert ${ingredientRows.length} dòng vào bảng ingredients.`);

  // 5. Sinh 1536-dim embeddings cho toàn bộ SEED_RECIPES
  console.log(`[seed-recipes] Đang sinh vector nhúng (1536-dim) cho ${SEED_RECIPES.length} công thức...`);
  const docs = SEED_RECIPES.map((r) => buildRecipeEmbeddingText(r));
  const embeddings = await embedTexts(docs);

  // 6. Upsert bảng `recipes` (tương thích cả trước & sau khi chạy migration `003_ai_rag.sql`)
  // Cột theo đúng schema 001_init.sql (recipes)
  const coreRecipeRows = SEED_RECIPES.map((r, idx) => ({
    id: r.id,
    name: r.name_vi ?? r.name,
    cuisine: r.cuisine ?? 'viet_nam',
    meal_type: r.meal_type ?? ['lunch', 'dinner'],
    diet_tags: r.diet_tags ?? [],
    allergens: r.allergens ?? [],
    equipment: r.equipment ?? [],
    cook_time_min: r.cook_time_min,
    base_servings: r.base_servings,
    steps: r.steps.map((s) => ({ n: s.n, text: s.text_vi ?? s.text, minutes: s.minutes })),
    macros: r.macros,
    image_url: r.image_url ?? null,
    source: 'seed',
    source_name: r.source_name ?? null,
    source_url: r.source_url ?? null,
    embedding: JSON.stringify(embeddings[idx]),
  }));


  for (let i = 0; i < coreRecipeRows.length; i += 50) {
    const chunk = coreRecipeRows.slice(i, i + 50);
    const { error } = await admin.from('recipes').upsert(chunk, { onConflict: 'id' });
    if (error) throw new Error(`Lỗi upsert bảng recipes (batch ${i}): ${error.message}`);
  }

  // Cập nhật các cột mở rộng song ngữ trong `003_ai_rag.sql` nếu migration đã chạy
  const extendedRows = SEED_RECIPES.map((r, idx) => ({
    ...coreRecipeRows[idx],
    name_en: r.name_en ?? r.name,
    cuisine_subregion: r.cuisine_subregion ?? null,
    est_cost_per_serving_vnd: r.est_cost_per_serving_vnd ?? null,
    steps_en: r.steps.map((s) => ({ n: s.n, text: s.text_en ?? s.text, minutes: s.minutes })),
  }));

  let bilingualSaved = true;
  for (let i = 0; i < extendedRows.length; i += 50) {
    const { error } = await admin.from('recipes').upsert(extendedRows.slice(i, i + 50), { onConflict: 'id' });
    if (error) {
      bilingualSaved = false;
      console.warn(
        `[seed-recipes] Lưu ý: Chưa ghi được cột mở rộng 003_ai_rag.sql (${error.message}). Hãy chạy supabase/migrations/003_ai_rag.sql trên Supabase SQL Editor rồi chạy lại seed:recipes để lưu đầy đủ cột tiếng Anh.`,
      );
      break;
    }
  }
  console.log(
    `[seed-recipes] Đã upsert ${SEED_RECIPES.length} công thức vào bảng recipes${bilingualSaved ? ' (kèm đầy đủ cột song ngữ EN/VI)' : ''}.`,
  );

  // 7. Làm mới & upsert bảng `recipe_ingredients`
  const allRecipeIds = SEED_RECIPES.map((r) => r.id);
  for (let i = 0; i < allRecipeIds.length; i += 100) {
    await admin.from('recipe_ingredients').delete().in('recipe_id', allRecipeIds.slice(i, i + 100));
  }

  const recipeIngredientRows = SEED_RECIPES.flatMap((r) =>
    r.ingredients.map((ing) => ({
      recipe_id: r.id,
      ingredient_id: ing.ingredient_id!,
      qty: ing.qty,
      unit: ing.unit,
    })),
  );

  for (let i = 0; i < recipeIngredientRows.length; i += 250) {
    const chunk = recipeIngredientRows.slice(i, i + 250);
    const { error } = await admin
      .from('recipe_ingredients')
      .upsert(chunk, { onConflict: 'recipe_id,ingredient_id' });
    if (error) throw new Error(`Lỗi upsert recipe_ingredients (batch ${i}): ${error.message}`);
  }

  // 8. Dọn sạch các công thức `seed` cũ (template ghép chữ trước đây) không còn trong SEED_RECIPES mới
  const { data: existingSeeds } = await admin.from('recipes').select('id').eq('source', 'seed');
  const { data: ratedRows } = await admin.from('ratings').select('recipe_id');
  const protectedRatedIds = new Set((ratedRows ?? []).map((r) => String(r.recipe_id)));
  const staleIds = (existingSeeds ?? [])
    .map((r) => String(r.id))
    .filter((id) => !seenRecipeIds.has(id) && !protectedRatedIds.has(id));

  if (staleIds.length > 0) {
    for (let i = 0; i < staleIds.length; i += 100) {
      const slice = staleIds.slice(i, i + 100);
      await admin.from('recipe_ingredients').delete().in('recipe_id', slice);
      await admin.from('recipes').delete().in('id', slice);
    }
    console.log(`[seed-recipes] Đã dọn sạch ${staleIds.length} công thức seed cũ lỗi thời trên DB.`);
  }

  console.log(
    `[seed-recipes] Hoàn tất! Đã ghi ${recipeIngredientRows.length} dòng recipe_ingredients. Bước tiếp theo: chạy scripts/seed-prices.ts để điền bảng ingredient_prices.`,
  );
}

main().catch((err) => {
  console.error('[seed-recipes] THẤT BẠI:', err);
  process.exit(1);
});
