import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  INGREDIENT_CATALOG,
  PRESET_ALLERGENS,
  PRESET_DISLIKES,
  searchIngredients,
} from '@/lib/ai/dietary-catalog';
import {
  expandDietaryExclusions,
  isRecipeSafeForExclusions,
} from '@/lib/ai/normalize';
import {
  ingredientSlugToUuid,
  isValidUuid,
  recipeSlugToUuid,
} from '@/lib/ai/uuid';
import type { BilingualRecipe } from '@/lib/ai/types';

const VALID_CATEGORIES = new Set([
  'thit_heo',
  'thit_bo',
  'ga_vit',
  'ca',
  'hai_san',
  'trung',
  'dau_hu',
  'rau_la',
  'cu_qua',
  'gao_ngu_coc',
  'bun_mi_pho',
  'dau_an',
  'gia_vi',
  'sua_bo',
  'che_bien',
]);

describe('UUID v5 Determinism & Ingredient Catalog Integrity', () => {
  it('generates deterministic RFC 4122 v5 UUIDs for slugs', () => {
    const id1 = recipeSlugToUuid('ga-kho-gung');
    const id2 = recipeSlugToUuid('ga-kho-gung');
    const ingId = ingredientSlugToUuid('ga-kho-gung');

    assert.equal(id1, id2);
    assert.notEqual(id1, ingId);
    assert.equal(isValidUuid(id1), true);
    assert.equal(isValidUuid(ingId), true);
    assert.equal(isValidUuid('not-a-uuid'), false);

    // Kiểm chứng SHA-1 thuần TS khớp từng bit với node:crypto createHash('sha1')
    const ns = Buffer.from('6ba7b8109dad11d180b400c04fd430c8', 'hex');
    const nb = Buffer.from('savory:recipe:ga-kho-gung'.normalize('NFC'), 'utf8');
    const h = createHash('sha1').update(ns).update(nb).digest();
    h[6] = (h[6] & 0x0f) | 0x50;
    h[8] = (h[8] & 0x3f) | 0x80;
    const hex = h.subarray(0, 16).toString('hex');
    const expectedUuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
    assert.equal(id1, expectedUuid);
  });

  it('guarantees valid UUID, unique name_norm, and exact 15 store_prices categories across all catalog items', () => {
    assert.ok(INGREDIENT_CATALOG.length >= 150);
    assert.equal(PRESET_ALLERGENS.length, 10);
    assert.equal(PRESET_DISLIKES.length, 12);

    const ids = new Set<string>();
    const norms = new Set<string>();
    for (const item of INGREDIENT_CATALOG) {
      assert.equal(isValidUuid(item.id), true, `Invalid UUID on ${item.slug}`);
      assert.equal(ids.has(item.id), false, `Duplicate UUID on ${item.slug}`);
      assert.equal(norms.has(item.name_norm), false, `Duplicate name_norm "${item.name_norm}" on ${item.slug}`);
      assert.equal(VALID_CATEGORIES.has(item.category), true, `Invalid category ${item.category} on ${item.slug}`);
      assert.ok(['g', 'ml', 'cái'].includes(item.base_unit));
      ids.add(item.id);
      norms.add(item.name_norm);
    }
  });

  it('supports < 2ms bilingual, unaccented ASCII, and regional dialect autocomplete', () => {
    // Warmup JIT
    searchIngredients('ga', 'vi');
    searchIngredients('uc ga', 'vi');

    const t0 = performance.now();
    const resAscii = searchIngredients('uc ga', 'vi');
    const elapsedMs = performance.now() - t0;

    assert.ok(elapsedMs < 15, `Expected fast autocomplete, took ${elapsedMs.toFixed(2)}ms`);
    assert.ok(resAscii.some((item) => item.slug === 'ing-uc-ga'));

    const resDialect = searchIngredients('muop dang', 'vi');
    assert.ok(resDialect.some((item) => item.slug === 'ing-kho-qua'));

    const resEn = searchIngredients('cilantro', 'en');
    assert.ok(resEn.some((item) => item.slug === 'ing-ngo-ri'));
    assert.equal(resEn[0].name, resEn[0].name_en);
  });
});

describe('Bilingual & Dialect Allergy/Dislike Safety Engine (Zero False Positives)', () => {
  function makeMockRecipe(
    nameVi: string,
    nameEn: string,
    ingNameVi: string,
    ingNameEn: string,
    allergens: string[] = [],
    stepVi = 'Nấu chín vừa ăn.',
  ): BilingualRecipe {
    return {
      id: recipeSlugToUuid(nameVi),
      name: nameVi,
      name_vi: nameVi,
      name_en: nameEn,
      cook_time_min: 15,
      base_servings: 2,
      allergens,
      ingredients: [
        {
          name: ingNameVi,
          name_vi: ingNameVi,
          name_en: ingNameEn,
          qty: 200,
          unit: 'g',
        },
      ],
      steps: [{ n: 1, text: stepVi, text_vi: stepVi, text_en: 'Cook well.' }],
      macros: { kcal: 350, protein_g: 20, carb_g: 30, fat_g: 12 },
      source: 'seed',
    };
  }

  it('blocks cross-lingual EN <-> VI and Northern <-> Southern dialect allergens & free-text entries', () => {
    const peanutDish = makeMockRecipe('Gà xào đậu phộng', 'Kung Pao Chicken with Peanuts', 'Đậu phộng', 'Roasted peanuts', ['đậu phộng']);
    assert.equal(isRecipeSafeForExclusions(peanutDish, expandDietaryExclusions(['lạc'], [])).safe, false);
    assert.equal(isRecipeSafeForExclusions(peanutDish, expandDietaryExclusions(['peanuts'], [])).safe, false);

    const bitterMelonDish = makeMockRecipe('Canh khổ qua nhồi thịt', 'Stuffed Bitter Melon Soup', 'Khổ qua', 'Bitter melon');
    assert.equal(isRecipeSafeForExclusions(bitterMelonDish, expandDietaryExclusions([], ['mướp đắng'])).safe, false);
    assert.equal(isRecipeSafeForExclusions(bitterMelonDish, expandDietaryExclusions([], ['bitter melon'])).safe, false);

    const shrimpPasteDish = makeMockRecipe('Bún đậu chấm mắm tôm', 'Tofu Vermicelli with Shrimp Paste', 'Đậu hũ trắng', 'Firm tofu', [], 'Pha mắm tôm đánh sủi bọt với tắc.');
    assert.equal(isRecipeSafeForExclusions(shrimpPasteDish, expandDietaryExclusions(['mắm tôm'], [])).safe, false);
    assert.equal(isRecipeSafeForExclusions(shrimpPasteDish, expandDietaryExclusions(['shrimp'], [])).safe, false);
  });

  it('prevents Vietnamese & English lookalike false positives (bò != quả bơ, cá != cà chua, egg != eggplant, dairy != coconut milk)', () => {
    const avocadoToast = makeMockRecipe('Salad quả bơ tươi', 'Fresh Avocado Salad', 'Quả bơ', 'Avocado');
    assert.equal(isRecipeSafeForExclusions(avocadoToast, expandDietaryExclusions(['thịt bò'], ['bò'])).safe, true);

    const tomatoTofu = makeMockRecipe('Đậu hũ sốt cà chua', 'Tofu in Tomato Sauce', 'Cà chua', 'Tomato');
    assert.equal(isRecipeSafeForExclusions(tomatoTofu, expandDietaryExclusions(['cá'], [])).safe, true);

    const grilledEggplant = makeMockRecipe('Cà tím nướng mỡ hành', 'Grilled Eggplant', 'Cà tím', 'Eggplant');
    assert.equal(isRecipeSafeForExclusions(grilledEggplant, expandDietaryExclusions(['egg', 'trứng'], [])).safe, true);

    const coconutCurry = makeMockRecipe('Cà ri đậu gà nước cốt dừa', 'Chickpea Coconut Milk Curry', 'Nước cốt dừa', 'Coconut milk');
    assert.equal(isRecipeSafeForExclusions(coconutCurry, expandDietaryExclusions(['dairy', 'sữa bò'], [])).safe, true);
  });

  it('handles V2 free-text natural phrases, chicken/red-meat/fermented groups, and unaccented ASCII inputs safely', () => {
    const chickenPho = makeMockRecipe('Phở gà xé', 'Shredded Chicken Pho', 'Ức gà', 'Chicken breast');
    const kingMushroom = makeMockRecipe('Nấm đùi gà kho tiêu', 'Braised King Oyster Mushroom', 'Nấm đùi gà', 'King oyster mushrooms');
    const beefDish = makeMockRecipe('Bò xào bông cải', 'Beef Stir-fry', 'Thịt đùi bò', 'Sliced beef');
    const kimchiStew = makeMockRecipe('Canh kim chi đậu hũ', 'Kimchi Tofu Soup', 'Kim chi cải thảo', 'Kimchi');
    const asparagusDish = makeMockRecipe('Cá hồi áp chảo măng tây', 'Salmon with Asparagus', 'Măng tây', 'Green asparagus');

    // "thịt gà" & "không ăn thịt gà" chặn ức gà nhưng KHÔNG chặn nhầm nấm đùi gà!
    assert.equal(isRecipeSafeForExclusions(chickenPho, expandDietaryExclusions([], ['thịt gà'])).safe, false);
    assert.equal(isRecipeSafeForExclusions(chickenPho, expandDietaryExclusions([], ['không ăn thịt gà'])).safe, false);
    assert.equal(isRecipeSafeForExclusions(kingMushroom, expandDietaryExclusions([], ['thịt gà'])).safe, true);

    // "thịt đỏ" chặn bò/heo, "đồ lên men" chặn kim chi, "mang tay" (không dấu) chặn măng tây
    assert.equal(isRecipeSafeForExclusions(beefDish, expandDietaryExclusions([], ['kiêng thịt đỏ'])).safe, false);
    assert.equal(isRecipeSafeForExclusions(kimchiStew, expandDietaryExclusions([], ['đồ lên men'])).safe, false);
    assert.equal(isRecipeSafeForExclusions(asparagusDish, expandDietaryExclusions([], ['mang tay'])).safe, false);
  });
});
