import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  classifyLowRatingIntent,
  generateWeeklyPlan,
  getRecipe,
  getTasteProfile,
  l2Normalize,
  loadUserTasteState,
  normalizeWebRecipeCandidate,
  recordRatingInMemory,
  swapMeal,
  updateTasteProfile,
} from '@/lib/ai';
import { expandDietaryExclusions } from '@/lib/ai/normalize';
import { SEED_RECIPES } from '@/lib/ai/seed-corpus';
import { isValidUuid } from '@/lib/ai/uuid';
import type { BilingualRecipe, BilingualWeeklyPlan } from '@/lib/ai/types';

describe('Weekly Plan Generation, LLM Hallucination Repair, & Fast Swap', () => {
  it('repairs hallucinated or unsafe LLM recipe_ids and enforces pack-elimination budget cap', async () => {
    const shrimpDish = SEED_RECIPES.find((r) => (r.allergens ?? []).includes('tôm'));
    assert.ok(shrimpDish);

    const plan = await generateWeeklyPlan(
      'test-repair-user',
      {
        household_size: 2,
        diet: 'none',
        cuisines: ['viet_nam'],
        allergies: ['tôm'],
        dislikes: ['khổ qua'],
        pantry_items: ['Muối', 'Đường', 'Nước mắm', 'Gạo'],
        meals: ['lunch', 'dinner'],
        days: [1, 2, 3, 4, 5],
        equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
        cook_time_max_min: 30,
        weekly_budget_vnd: 360000,
        goal: 'maintain',
      },
      360000,
      'en',
      {
        skipWebSearch: true,
        mockLlmSelector: async (cands) => ({
          meals: [
            // Cố tình chèn món chứa tôm (vi phạm dị ứng) và UUID giả mạo (hallucination)
            { day: 1, meal: 'lunch', recipe_id: shrimpDish.id, reason_vi: 'Lỗi', reason_en: 'Unsafe' },
            { day: 1, meal: 'dinner', recipe_id: '99999999-9999-4999-8999-999999999999', reason_vi: 'Ảo', reason_en: 'Fake' },
            ...([2, 3, 4, 5] as const).flatMap((d) => [
              { day: d, meal: 'lunch' as const, recipe_id: cands.lunch[0].id, reason_vi: 'Ngon', reason_en: 'Good' },
              { day: d, meal: 'dinner' as const, recipe_id: cands.dinner[0].id, reason_vi: 'Ngon', reason_en: 'Good' },
            ]),
          ],
          summary_vi: 'Thực đơn thử nghiệm',
          summary_en: 'Test weekly plan',
        }),
      },
    );

    assert.equal(plan.meals.length, 10);
    assert.ok(plan.est_cost_vnd <= 360000, `Expected <= 360000, got ${plan.est_cost_vnd}`);
    assert.equal(
      plan.meals.reduce((s, m) => s + m.est_cost_vnd, 0),
      plan.est_cost_vnd,
      'Sum of meal costs must equal plan.est_cost_vnd exactly',
    );
    assert.equal(plan.meals.some((m) => m.recipe_id === shrimpDish.id), false, 'Shrimp allergen must be stripped');
    assert.equal(plan.meals.some((m) => m.recipe_id === '99999999-9999-4999-8999-999999999999'), false);
    assert.ok(plan.meals.every((m) => isValidUuid(m.recipe_id)));
    assert.ok(plan.meals.every((m) => Boolean(m.recipe_name_vi && m.recipe_name_en)));
  });

  it('swaps a single meal in < 500ms while preserving budget and exact meal-cost sum', async () => {
    const profile = {
      household_size: 2,
      diet: 'eat_clean',
      allergies: ['đậu phộng'],
      dislikes: [],
      pantry_items: ['Gạo', 'Dầu ăn', 'Muối'],
      meals: ['lunch', 'dinner'] as ('lunch' | 'dinner')[],
      days: [1, 2, 3, 4, 5] as (1 | 2 | 3 | 4 | 5)[],
      equipment: ['stove', 'rice_cooker', 'nonstick_pan'],
      cook_time_max_min: 30,
      weekly_budget_vnd: 480000,
      goal: 'lose' as const,
    };

    const initial = await generateWeeklyPlan('test-swap-user', profile, 480000, 'vi', {
      skipWebSearch: true,
    });
    const oldId = initial.meals[0].recipe_id;

    const t0 = performance.now();
    const swapped = await swapMeal(initial, initial.meals[0].day, initial.meals[0].meal, profile, 'vi');
    const elapsedMs = performance.now() - t0;

    assert.ok(elapsedMs < 500, `Expected swapMeal < 500ms, took ${elapsedMs.toFixed(1)}ms`);
    assert.notEqual(swapped.meals[0].recipe_id, oldId);
    assert.ok(swapped.est_cost_vnd <= 480000);
    assert.equal(
      swapped.meals.reduce((s, m) => s + m.est_cost_vnd, 0),
      swapped.est_cost_vnd,
    );
  });
});

describe('Recipe Scaling, Base Servings Probe Contract, Web Normalization & Rocchio Taste Loop', () => {
  it('preserves original base_servings for /api/recipes/[id] probe and throws RECIPE_NOT_FOUND on missing ID', async () => {
    const sample = SEED_RECIPES[0];
    const scaled = await getRecipe(sample.id, 5, 'en');

    assert.equal(scaled.base_servings, sample.base_servings, 'Must preserve original base_servings for route probe');
    assert.equal(scaled.name, sample.name_en);
    assert.ok(scaled.ingredients[0].qty > sample.ingredients[0].qty);

    await assert.rejects(
      () => getRecipe('00000000-0000-4000-8000-999999999999', 2, 'vi'),
      /RECIPE_NOT_FOUND/,
    );
  });

  it('normalizes web recipe candidates with deterministic UUIDs and blocks hidden allergens in ingredients/steps', () => {
    const safeWeb = normalizeWebRecipeCandidate(
      {
        name_vi: 'Đậu hũ non sốt nấm đông cô thanh đạm',
        name_en: 'Silken Tofu with Shiitake Mushroom Sauce',
        cuisine: 'viet_nam',
        cuisine_subregion: 'Miền Nam',
        meal_type: ['dinner'],
        diet_tags: ['vegan', 'vegetarian'],
        allergens: ['đậu nành'],
        equipment: ['stove'],
        cook_time_min: 18,
        base_servings: 2,
        ingredients: [
          { name_vi: 'Đậu hũ non', name_en: 'Silken tofu', qty: 300, unit: 'g' },
          { name_vi: 'Nấm đùi gà', name_en: 'King oyster mushrooms', qty: 150, unit: 'g' },
          { name_vi: 'Nước tương', name_en: 'Soy sauce', qty: 15, unit: 'ml' },
        ],
        steps: [
          { n: 1, text_vi: 'Cắt đậu hũ non thành miếng vuông.', text_en: 'Cube silken tofu.', minutes: 5 },
          { n: 2, text_vi: 'Xào nấm và rưới sốt lên đậu hũ.', text_en: 'Sauté mushrooms and pour over tofu.', minutes: 10 },
        ],
        macros: { kcal: 260, protein_g: 16, carb_g: 14, fat_g: 12 },
        source_name: 'Cookpad VN',
        source_url: 'https://cookpad.com/vn/cong-thuc/12345',
      },
      expandDietaryExclusions(['tôm'], []),
    );

    assert.ok(safeWeb);
    assert.equal(isValidUuid(safeWeb.id), true);
    assert.equal(safeWeb.source, 'web');

    // Nếu người dùng dị ứng đậu nành (soy) -> phải trả về null ngay lập tức!
    const blockedWeb = normalizeWebRecipeCandidate(
      {
        name_vi: 'Đậu hũ non sốt nấm',
        name_en: 'Silken Tofu with Mushrooms',
        cuisine: 'viet_nam',
        cuisine_subregion: 'Miền Nam',
        meal_type: ['dinner'],
        diet_tags: ['vegan'],
        allergens: [],
        equipment: ['stove'],
        cook_time_min: 15,
        base_servings: 2,
        ingredients: [
          { name_vi: 'Đậu hũ non', name_en: 'Silken tofu', qty: 300, unit: 'g' },
          { name_vi: 'Nấm đùi gà', name_en: 'Mushrooms', qty: 150, unit: 'g' },
          { name_vi: 'Muối biển', name_en: 'Sea salt', qty: 3, unit: 'g' },
        ],
        steps: [
          { n: 1, text_vi: 'Cắt miếng vừa ăn.', text_en: 'Slice into cubes.', minutes: 5 },
          { n: 2, text_vi: 'Hấp chín nhẹ nhàng.', text_en: 'Steam gently until hot.', minutes: 10 },
        ],
        macros: { kcal: 220, protein_g: 14, carb_g: 10, fat_g: 10 },
        source_name: 'Cookpad VN',
        source_url: 'https://cookpad.com/vn/cong-thuc/12345',
      },
      expandDietaryExclusions(['soy'], []),
    );
    assert.equal(blockedWeb, null);
  });

  it('prevents NaN on zero-vector / 3-star ratings and updates bilingual Rocchio taste profile on 5-star & 1-star feedback', async () => {
    assert.equal(l2Normalize([0, 0, 0]), null);

    const userId = 'taste-loop-test-user';
    const dishNeutral = SEED_RECIPES[0];
    const dishLoved = SEED_RECIPES[5];
    const dishDisliked = SEED_RECIPES[12];

    // 1. Chỉ chấm 3 sao -> không được sinh NaN
    recordRatingInMemory(userId, dishNeutral.id, 3, 'hơi mặn');
    await updateTasteProfile(userId);
    const tpAfterNeutral = await getTasteProfile(userId, 'vi');
    assert.ok(tpAfterNeutral.summary.length > 0);
    assert.ok(tpAfterNeutral.disliked_tags.length > 0);

    // 2. Chấm 5 sao + 1 sao kèm bình luận -> cập nhật cả VI và EN
    recordRatingInMemory(userId, dishLoved.id, 5, 'Rất ngon miệng, vừa vị!');
    recordRatingInMemory(userId, dishDisliked.id, 1, 'quá cay và nhiều dầu mỡ');
    await updateTasteProfile(userId);

    const tpVi = await getTasteProfile(userId, 'vi');
    const tpEn = await getTasteProfile(userId, 'en');
    assert.notEqual(tpVi.summary, tpEn.summary);
    assert.ok(tpVi.liked_tags.length > 0);
    assert.ok(tpEn.disliked_tags.length > 0);
    assert.equal(tpVi.ratings_map[dishLoved.id], 5);
    assert.equal(tpVi.ratings_map[dishDisliked.id], 1);
  });

  it('distinguishes dual-intent 1-2 star feedback: explicit rejection blocks dish while seasoning comments ("mặn quá", "chua quá") only adjust taste', async () => {
    assert.equal(classifyLowRatingIntent(2, 'hơi mặn quá và hơi chua'), 'adjust_taste');
    assert.equal(classifyLowRatingIntent(1, 'tôi không thích món này, ghét lắm'), 'reject_dish');
    assert.equal(classifyLowRatingIntent(2, 'Lý do: Món giống “Cá kho”'), 'reject_dish');

    const userId = 'dual-intent-feedback-user';
    const saltyDish = SEED_RECIPES[2];
    const hatedDish = SEED_RECIPES[3];

    recordRatingInMemory(userId, saltyDish.id, 2, 'mặn quá, chua quá');
    recordRatingInMemory(userId, hatedDish.id, 1, 'không thích món này');
    await updateTasteProfile(userId);

    const state = await loadUserTasteState(userId);
    assert.equal(state.blockedRecipeIds.has(hatedDish.id), true, 'Explicitly hated dish must be hard-blocked');
    assert.equal(state.blockedRecipeIds.has(saltyDish.id), false, 'Seasoning-only complaint must NOT hard-block dish');
    assert.equal(state.penalizedRecipeIds.has(saltyDish.id), true, 'Seasoning complaint receives mild cooldown');
  });

  it('validates committed lib/mocks/plan.json and lib/mocks/recipe.json contracts', () => {
    const mocksDir = join(process.cwd(), 'lib', 'mocks');
    const mockPlan = JSON.parse(readFileSync(join(mocksDir, 'plan.json'), 'utf8')) as BilingualWeeklyPlan;
    const mockRecipe = JSON.parse(readFileSync(join(mocksDir, 'recipe.json'), 'utf8')) as BilingualRecipe;

    assert.equal(isValidUuid(mockPlan.plan_id), true);
    assert.equal(mockPlan.meals.length, 21);
    assert.ok(mockPlan.est_cost_vnd <= mockPlan.budget_vnd);
    assert.ok(mockPlan.meals.every((m) => isValidUuid(m.recipe_id)));

    assert.equal(isValidUuid(mockRecipe.id), true);
    assert.ok(mockRecipe.ingredients.length >= 3);
    assert.ok(mockRecipe.steps.length >= 2);
  });
});
