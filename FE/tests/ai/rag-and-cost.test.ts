import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buildCartFromPlan as dungBuildCartFromPlan } from '@/lib/payments/cart';
import { matchProduct, toBaseUnit } from '@/lib/payments/prices';
import { STORES } from '@/lib/contract';
import { DIETS } from '@/app/api/_lib/schemas';
import { SEED_RECIPES } from '@/lib/ai/seed-corpus';
import { INGREDIENT_CATALOG } from '@/lib/ai/dietary-catalog';
import { BilingualRecipeSchema } from '@/lib/ai/schemas';
import { filterCandidateRecipes } from '@/lib/ai/rag';
import {
  buildCartFromPlan as aiBuildCartFromPlan,
  consolidateWeeklyBasket,
  estimateIngredientCost,
  getSyncStorePriceRows,
} from '@/lib/ai/cost';
import { getRecipe } from '@/lib/ai/recipe';
import { generateWeeklyPlan } from '@/lib/ai/plan';

describe('Seed Corpus & RAG Hard Filtering across all Official Diets', () => {
  it('validates all 266+ bilingual seed recipes against Zod v4 schema', () => {
    assert.ok(SEED_RECIPES.length >= 200);
    for (const r of SEED_RECIPES) {
      const res = BilingualRecipeSchema.safeParse(r);
      assert.equal(res.success, true, `Invalid recipe ${r.name}: ${!res.success ? res.error.message : ''}`);
    }
  });

  it('finds safe breakfast, lunch, and dinner candidates for every diet in DIETS + pescatarian', () => {
    const allDiets = [...DIETS, 'pescatarian'] as const;
    for (const diet of allDiets) {
      for (const slot of ['breakfast', 'lunch', 'dinner'] as const) {
        const filtered = filterCandidateRecipes(
          SEED_RECIPES,
          {
            household_size: 2,
            diet,
            allergies: ['tôm'],
            dislikes: [],
            equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
            cook_time_max_min: 45,
            weekly_budget_vnd: 600000,
            goal: 'maintain',
          },
          slot,
        );
        assert.ok(
          filtered.length >= 2,
          `Expected >= 2 candidates for diet=${diet}, slot=${slot}, got ${filtered.length}`,
        );
      }
    }
  });

  it('never relaxes allergies even when relaxDislikes, relaxCookTime, and relaxDiet are all true', () => {
    const filtered = filterCandidateRecipes(
      SEED_RECIPES,
      {
        household_size: 2,
        diet: 'none',
        allergies: ['tôm', 'đậu phộng'],
        dislikes: ['hành lá'],
        equipment: [],
        cook_time_max_min: 10,
        weekly_budget_vnd: 500000,
        goal: 'maintain',
      },
      'dinner',
      { relaxDislikes: true, relaxCookTime: true, relaxDiet: true },
    );

    assert.ok(filtered.length > 20);
    for (const r of filtered) {
      assert.equal((r.allergens ?? []).includes('tôm'), false);
      assert.equal((r.allergens ?? []).includes('đậu phộng'), false);
    }
  });
});

describe('Cross-Recipe Consolidation & Zero-Drift Parity with lib/payments/cart.ts', () => {
  it('consolidates shared ingredients across meals and subtracts pantry items in both VI and EN', () => {
    const chickenRecipes = SEED_RECIPES.filter((r) =>
      r.ingredients.some((i) => i.name_vi === 'Ức gà'),
    ).slice(0, 3);
    assert.equal(chickenRecipes.length, 3);

    const basketWithoutPantry = consolidateWeeklyBasket(
      chickenRecipes.map((r) => ({ recipe_id: r.id, servings: 2 })),
      [],
      'coop',
      'vi',
    );
    const chickenLines = basketWithoutPantry.items.filter((i) => i.name.includes('Ức gà'));
    assert.equal(chickenLines.length, 1, 'Shared chicken breast across 3 meals must consolidate into 1 cart line');
    assert.ok(chickenLines[0].need_qty >= 600);

    const basketWithEnPantry = consolidateWeeklyBasket(
      chickenRecipes.map((r) => ({ recipe_id: r.id, servings: 2 })),
      ['rice', 'cooking oil', 'salt', 'fish sauce'],
      'coop',
      'en',
    );
    assert.ok(basketWithEnPantry.total_vnd <= basketWithoutPantry.total_vnd);
    assert.ok(basketWithEnPantry.items.some((i) => i.in_pantry === true));
  });

  it('achieves 0 VND drift against Dung lib/payments/cart.ts on a full 21-meal family plan', async () => {
    const storeRows = getSyncStorePriceRows();
    assert.ok(storeRows.length > 3000, 'Expected real 3,621 Co.op & GO! store_prices rows');

    const pantry = ['Muối', 'Đường', 'Nước mắm', 'Gạo'];
    const plan = await generateWeeklyPlan(
      'test-parity-user',
      {
        household_size: 2.5,
        adults: 2,
        kids: 1,
        diet: 'none',
        cuisines: ['viet_nam'],
        allergies: ['tôm'],
        dislikes: [],
        pantry_items: pantry,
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

    // Mô phỏng đúng bảng `ingredient_prices` sau khi chạy `scripts/seed-prices.ts` của Dũng (score >= 2.5)
    const seededIngredientPrices = INGREDIENT_CATALOG.flatMap((c) => {
      const baseUnit = toBaseUnit(1, c.base_unit).unit;
      return STORES.flatMap((store) => {
        const m = matchProduct(c.name_vi, store, baseUnit, storeRows);
        if (!m || m.score < 2.5) return [];
        return [
          {
            ingredient_id: c.id,
            store,
            product_name: m.row.name,
            pack_qty: m.pack.qty,
            pack_unit: m.pack.unit,
            price_vnd: m.row.price_vnd,
            url: m.row.url,
          },
        ];
      });
    });

    const fakeAdmin = {
      from(table: string) {
        if (table === 'ingredients') {
          return {
            select: () => ({
              in: async (_col: string, vals: string[]) => ({
                data: INGREDIENT_CATALOG.filter((c) => vals.includes(c.name_norm)).map((c) => ({
                  id: c.id,
                  name_norm: c.name_norm,
                })),
                error: null,
              }),
            }),
          };
        }
        if (table === 'ingredient_prices') {
          return {
            select: () => ({
              in: async (_col: string, ids: string[]) => ({
                data: seededIngredientPrices.filter((p) => ids.includes(p.ingredient_id)),
                error: null,
              }),
            }),
          };
        }
        if (table === 'store_prices') {
          return {
            select: () => ({
              in: () => ({
                order: () => ({
                  range: async (from: number, to: number) => ({
                    data: storeRows.slice(from, to + 1),
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      },
    } as unknown as SupabaseClient;

    const aiCart = await aiBuildCartFromPlan(plan, pantry, undefined, 'vi');
    const dungCart = await dungBuildCartFromPlan(
      plan,
      { pantryItems: pantry },
      {
        admin: fakeAdmin,
        getRecipe: (id, s) => getRecipe(id, s, 'vi'),
        estimateIngredientCost,
      },
    );

    // Kiểm tra tổng khối lượng gộp chéo từng nguyên liệu VÀ tổng tiền 2 siêu thị khớp TUYỆT ĐỐI 0đ sai số!
    assert.equal(aiCart.items.length, dungCart.items.length);
    const aiQtyByNorm = new Map(aiCart.items.map((i) => [`${i.ingredient_id}|${i.need_unit}`, i.need_qty]));
    for (const dItem of dungCart.items) {
      assert.equal(
        aiQtyByNorm.get(`${dItem.ingredient_id}|${dItem.need_unit}`),
        dItem.need_qty,
        `Quantity mismatch on ${dItem.name}`,
      );
    }

    assert.ok(plan.est_cost_vnd <= 600000, `Expected plan cost <= 600000, got ${plan.est_cost_vnd}`);
    assert.equal(aiCart.store, dungCart.store);
    assert.equal(aiCart.total_vnd, dungCart.total_vnd, 'Expected 0 VND drift between AI optimizer and /api/cart/from-plan');
    assert.equal(plan.est_cost_vnd, dungCart.total_vnd, 'plan.est_cost_vnd must equal /api/cart/from-plan total_vnd');
    assert.deepEqual(aiCart.store_totals, dungCart.store_totals);
  });

  it('enforces strict subregion filtering, high weekly dish diversity, and clean supermarket SKU matching', async () => {
    const storeRows = getSyncStorePriceRows();
    const goChicken = matchProduct('Ức gà', 'go', 'g', storeRows);
    assert.ok(!goChicken || !goChicken.row.name.toLowerCase().includes('xông khói'), 'Must never match smoked chicken');

    const coopSoy = matchProduct('Nước tương', 'coop', 'ml', storeRows);
    assert.ok(!coopSoy || !coopSoy.row.name.toLowerCase().includes('kikkoman'), 'Must prefer standard soy sauce over Kikkoman');

    const goCabbageEst = await estimateIngredientCost('ing-bap-cai-trang', 1800, 'g', 'go');
    assert.ok(goCabbageEst <= 120000, `Expected realistic GO! cabbage estimate <= 120k, got ${goCabbageEst}`);

    const koreanFiltered = filterCandidateRecipes(
      SEED_RECIPES,
      {
        household_size: 2,
        diet: 'none',
        cuisines: ['a_dong'],
        cuisine_subregions: ['Hàn Quốc'],
        allergies: [],
        dislikes: [],
        equipment: [],
        cook_time_max_min: 60,
        weekly_budget_vnd: 800000,
        goal: 'maintain',
      },
      'dinner',
    );
    assert.ok(koreanFiltered.length >= 12, `Expected >= 12 Korean dinners, got ${koreanFiltered.length}`);
    assert.ok(koreanFiltered.every((r) => r.cuisine_subregion === 'Hàn Quốc'));

    // Kiểm tra 14 bữa trưa + tối trong tuần không lặp món nào (14/14 unique!)
    const variedPlan = await generateWeeklyPlan(
      'test-diversity-user',
      {
        household_size: 2,
        diet: 'eat_clean',
        cuisines: ['viet_nam', 'a_dong', 'au_my'],
        allergies: [],
        dislikes: [],
        pantry_items: ['Muối', 'Dầu ăn', 'Gạo'],
        meals: ['lunch', 'dinner'],
        days: [1, 2, 3, 4, 5, 6, 7],
        equipment: ['stove', 'rice_cooker', 'nonstick_pan', 'air_fryer'],
        cook_time_max_min: 45,
        weekly_budget_vnd: 750000,
        goal: 'maintain',
      },
      750000,
      'vi',
      { skipWebSearch: true },
    );
    const uniqueDishIds = new Set(variedPlan.meals.map((m) => m.recipe_id));
    assert.equal(uniqueDishIds.size, 14, `Expected 14/14 unique lunch+dinner dishes, got ${uniqueDishIds.size}`);
  });
});
