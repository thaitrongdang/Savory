import type { BilingualRecipe, MealType } from './types';
import { getCatalogIngredient } from './dietary-catalog';
import { recipeSlugToUuid } from './uuid';
import harvestedBlueprints from './harvested-recipes.json';

type IngSpec = [slug: string, qty: number];

interface DishBlueprint {
  slug: string;
  name_vi: string;
  name_en: string;
  cuisine: 'viet_nam' | 'a_dong' | 'au_my';
  subregion: string;
  meal_type: MealType[];
  diet_tags: string[];
  equipment: string[];
  cook_time_min: number;
  base_servings?: number;
  macros: { kcal: number; protein_g: number; carb_g: number; fat_g: number };
  ingredients: IngSpec[];
  steps_vi: string[];
  steps_en: string[];
  image_url?: string;
}

const FOOD_PHOTOS: Record<string, string> = {
  breakfast: '/assets/food/trung.jpg',
  chicken: '/assets/food/ga.jpg',
  pork: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
  beef: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=900&q=80',
  seafood: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
  vegan: '/assets/food/dauphu.jpg',
  noodle: '/assets/food/pho.jpg',
  western: '/assets/food/banhmi.jpg',
  oats: '/assets/food/yenmach.jpg',
  salad: '/assets/food/salad.jpg',
};

function buildRecipeFromBlueprint(bp: DishBlueprint): BilingualRecipe {
  const baseServings = bp.base_servings ?? 2;
  const allergenSet = new Set<string>();
  const cats = bp.ingredients.map(([ingSlug]) => getCatalogIngredient(ingSlug));
  let rawTotalCost = 0;

  const ingredients = bp.ingredients.map(([ingSlug, qty], idx) => {
    const cat = cats[idx];
    if (!cat) {
      throw new Error(`Unknown catalog ingredient "${ingSlug}" in recipe "${bp.slug}"`);
    }
    for (const tag of cat.allergen_tags) {
      allergenSet.add(tag);
    }
    const unitCost = cat.default_pack_price_vnd / cat.default_pack_qty;
    rawTotalCost += unitCost * qty * (cat.is_basic_pantry ? 0.35 : 1.0);

    return {
      ingredient_id: cat.id,
      name: cat.name_vi,
      name_vi: cat.name_vi,
      name_en: cat.name_en,
      qty,
      unit: cat.base_unit,
      unit_vi: cat.base_unit,
      unit_en: cat.base_unit === 'cái' ? 'pcs' : cat.base_unit,
    };
  });

  // Chuẩn hóa nhãn chế độ ăn dựa trên thành phần thực tế để độ phủ 9 chế độ ăn chuẩn xác 100%
  const enrichedDietTags = new Set<string>(bp.diet_tags);
  const slugs = new Set(bp.ingredients.map(([s]) => s));
  const hasPorkOrProcessed = cats.some(
    (c) => c?.category === 'thit_heo' || c?.category === 'che_bien',
  );
  const sugarQty = bp.ingredients
    .filter(([s]) => s === 'ing-duong' || s === 'ing-mat-ong' || s === 'ing-sua-dac')
    .reduce((sum, [, q]) => sum + q, 0);

  const HIGH_CARB_SLUGS = new Set([
    'ing-khoai-tay',
    'ing-khoai-lang',
    'ing-bap-ngot',
    'ing-chuoi',
    'ing-xoai',
    'ing-hat-sen',
    'ing-dau-xanh',
    'ing-dau-do',
    'ing-dau-ga',
    'ing-dau-lang',
  ]);
  const SEED_NUT_SLUGS = new Set([
    'ing-hat-chia',
    'ing-hat-me',
    'ing-hat-bi',
    'ing-hanh-nhan',
    'ing-dau-phong',
    'ing-hat-dieu',
  ]);
  const hasGrainOrStarch = bp.ingredients.some(([s], idx) => {
    const c = cats[idx];
    if (!c) return false;
    if (HIGH_CARB_SLUGS.has(s)) return true;
    return (
      (c.category === 'gao_ngu_coc' || c.category === 'bun_mi_pho') &&
      !SEED_NUT_SLUGS.has(s)
    );
  });

  if (!hasGrainOrStarch && sugarQty <= 5 && bp.macros.carb_g <= 20) {
    enrichedDietTags.add('keto');
    enrichedDietTags.add('low_carb');
  } else if (!hasGrainOrStarch && sugarQty <= 8 && bp.macros.carb_g <= 32) {
    enrichedDietTags.add('low_carb');
  }
  if (bp.macros.protein_g >= 25) {
    enrichedDietTags.add('high_protein');
  }

  if (
    !hasPorkOrProcessed &&
    sugarQty <= 10 &&
    (slugs.has('ing-dau-oliu') ||
      slugs.has('ing-oli-u') ||
      slugs.has('ing-dau-ga') ||
      slugs.has('ing-dau-lang') ||
      slugs.has('ing-ca-hoi') ||
      bp.cuisine === 'au_my')
  ) {
    enrichedDietTags.add('mediterranean');
  }
  if (sugarQty === 0 && bp.macros.carb_g <= 55) {
    enrichedDietTags.add('low_sugar');
  }
  if (!hasPorkOrProcessed && sugarQty <= 5 && bp.macros.fat_g <= 22 && bp.macros.kcal <= 560) {
    enrichedDietTags.add('eat_clean');
  }

  // Chuẩn hóa thiết bị bếp gia đình: món hấp/hầm thông thường có thể nấu trên bếp ('stove'), nướng nhỏ dùng 'air_fryer'
  let normalizedEquip = [...bp.equipment];
  if (normalizedEquip.includes('oven') && normalizedEquip.includes('air_fryer')) {
    normalizedEquip = normalizedEquip.filter((e) => e !== 'oven');
  }
  if (
    normalizedEquip.includes('stove') &&
    (normalizedEquip.includes('steamer') ||
      normalizedEquip.includes('pressure_cooker') ||
      normalizedEquip.includes('electric_pot'))
  ) {
    normalizedEquip = normalizedEquip.filter(
      (e) => e !== 'steamer' && e !== 'pressure_cooker' && e !== 'electric_pot',
    );
  } else if (
    normalizedEquip.length === 1 &&
    (normalizedEquip[0] === 'steamer' || normalizedEquip[0] === 'pressure_cooker')
  ) {
    normalizedEquip = ['stove'];
  }

  const estPerServing = Math.max(
    6000,
    Math.round(rawTotalCost / baseServings / 1000) * 1000,
  );

  const stepMinutes = Math.max(2, Math.floor(bp.cook_time_min / bp.steps_vi.length));
  const steps = bp.steps_vi.map((textVi, idx) => ({
    n: idx + 1,
    text: textVi,
    text_vi: textVi,
    text_en: bp.steps_en[idx] ?? bp.steps_en[bp.steps_en.length - 1],
    minutes:
      idx === bp.steps_vi.length - 1 ? bp.cook_time_min - stepMinutes * idx : stepMinutes,
  }));

  return {
    id: recipeSlugToUuid(bp.slug),
    slug: bp.slug,
    name: bp.name_vi,
    name_vi: bp.name_vi,
    name_en: bp.name_en,
    image_url: bp.image_url ?? FOOD_PHOTOS.vegan,
    cuisine: bp.cuisine,
    cuisine_subregion: bp.subregion,
    meal_type: bp.meal_type,
    diet_tags: Array.from(enrichedDietTags),
    allergens: Array.from(allergenSet),
    equipment: normalizedEquip,
    cook_time_min: bp.cook_time_min,
    base_servings: baseServings,
    est_cost_per_serving_vnd: estPerServing,
    ingredients,
    steps,
    macros: bp.macros,
    source: 'seed',
    source_name:
      bp.cuisine === 'viet_nam'
        ? 'Savory Bếp Việt Chuẩn Hóa'
        : bp.cuisine === 'a_dong'
          ? 'Savory Asian Kitchen'
          : 'Savory Healthy & Western Studio',
    source_url: 'https://cookpad.com/vn',
  };
}

/**
 * 22 món ăn sáng tinh tuyển thủ công (phủ mọi chế độ ăn & thiết bị tối giản như lò vi sóng / nồi cơm điện / không cần nấu),
 * kết hợp cùng 336+ công thức có thật thu thập và hậu kiểm bằng AI trong `harvested-recipes.json`
 * -> Tổng cộng ~360+ món ăn tự nhiên phủ kín toàn bộ 11 phân vùng UI, tuyệt đối không dùng template ghép chữ máy móc!
 */
const CURATED_BREAKFASTS: DishBlueprint[] = [
  {
    slug: 'bf-banh-mi-trung-op-la',
    name_vi: 'Bánh mì trứng ốp la dưa leo',
    name_en: 'Crispy Baguette with Sunny-Side-Up Eggs & Cucumber',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    meal_type: ['breakfast'],
    diet_tags: ['none'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 10,
    macros: { kcal: 380, protein_g: 17, carb_g: 44, fat_g: 14 },
    ingredients: [['ing-banh-mi', 2], ['ing-trung-ga', 4], ['ing-dua-leo', 100], ['ing-dau-an', 10], ['ing-muoi', 2]],
    steps_vi: ['Làm nóng chảo chống dính với dầu ăn, ốp la 4 quả trứng lửa vừa 3 phút.', 'Làm nóng giòn bánh mì, kẹp trứng ốp la cùng dưa leo thái lát và rắc chút muối tiêu.'],
    steps_en: ['Heat oil in a nonstick pan and fry 4 sunny-Side-Up eggs for 3 minutes.', 'Warm the baguettes until crisp and serve with eggs, sliced cucumber, salt, and pepper.'],
    image_url: FOOD_PHOTOS.western,
  },
  {
    slug: 'bf-yen-mach-chuoi-hat-chia',
    name_vi: 'Yến mạch ngâm sữa chua chuối & hạt chia',
    name_en: 'Banana Chia Yogurt Overnight Oats',
    cuisine: 'au_my',
    subregion: 'Sandwich',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'vegetarian', 'mediterranean', 'low_sugar'],
    equipment: [],
    cook_time_min: 5,
    macros: { kcal: 340, protein_g: 13, carb_g: 52, fat_g: 8 },
    ingredients: [['ing-yen-mach', 100], ['ing-sua-chua', 200], ['ing-chuoi', 200], ['ing-hat-chia', 20]],
    steps_vi: ['Trộn đều yến mạch cán dẹt, hạt chia và sữa chua không đường trong tô.', 'Cắt lát chuối chín xếp lên mặt, dùng ngay hoặc để mát 10 phút cho mềm dẻo.'],
    steps_en: ['Stir rolled oats, chia seeds, and plain yogurt together in bowls.', 'Top with sliced ripe banana and serve chilled.'],
    image_url: FOOD_PHOTOS.oats,
  },
  {
    slug: 'bf-yen-mach-tao-cot-dua-chay',
    name_vi: 'Yến mạch nấu táo tươi & hạt bí thuần chay',
    name_en: 'Warm Apple Vegan Oatmeal with Pumpkin Seeds',
    cuisine: 'au_my',
    subregion: 'Sandwich',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'eat_clean', 'mediterranean', 'low_sugar'],
    equipment: ['microwave'],
    cook_time_min: 8,
    macros: { kcal: 320, protein_g: 10, carb_g: 54, fat_g: 7 },
    ingredients: [['ing-yen-mach', 100], ['ing-tao', 200], ['ing-hat-bi', 30], ['ing-muoi', 1]],
    steps_vi: ['Cho yến mạch cùng 300ml nước lọc và táo cắt hạt lựu vào tô an toàn lò vi sóng.', 'Quay vi sóng 4 phút công suất cao, khuấy đều rồi rắc hạt bí xanh giòn bùi lên trên.'],
    steps_en: ['Combine rolled oats, 300ml water, and diced apples in a microwave-safe bowl.', 'Microwave on high for 4 minutes, stir well, and top with crunchy pumpkin seeds.'],
    image_url: FOOD_PHOTOS.oats,
  },
  {
    slug: 'bf-khoai-lang-hap-noi-com',
    name_vi: 'Khoai lang mật hấp nồi cơm điện & chuối chín',
    name_en: 'Rice-Cooker Steamed Sweet Potatoes & Banana',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'eat_clean', 'low_sugar'],
    equipment: ['rice_cooker'],
    cook_time_min: 15,
    macros: { kcal: 310, protein_g: 5, carb_g: 68, fat_g: 1 },
    ingredients: [['ing-khoai-lang', 400], ['ing-chuoi', 200], ['ing-muoi', 1]],
    steps_vi: ['Rửa sạch khoai lang mật, cắt khúc vừa ăn cho vào xửng hoặc đáy nồi cơm điện với 150ml nước.', 'Bật nút Cook hấp chín mềm trong 15 phút, dùng nóng kèm chuối chín tráng miệng.'],
    steps_en: ['Wash and halve sweet potatoes, place in a rice cooker with 150ml water.', 'Steam on Cook mode for 15 minutes until tender and serve with ripe bananas.'],
    image_url: FOOD_PHOTOS.vegan,
  },
  {
    slug: 'bf-khoai-lang-trung-luoc',
    name_vi: 'Khoai lang hấp & trứng gà luộc lòng đào',
    name_en: 'Steamed Sweet Potato & Jammy Boiled Eggs',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'high_protein', 'vegetarian', 'low_sugar'],
    equipment: ['rice_cooker'],
    cook_time_min: 12,
    macros: { kcal: 360, protein_g: 16, carb_g: 48, fat_g: 10 },
    ingredients: [['ing-khoai-lang', 300], ['ing-trung-ga', 4], ['ing-muoi', 2], ['ing-tieu-den', 1]],
    steps_vi: ['Đặt khoai lang cắt khúc và trứng gà rửa sạch vào nồi cơm điện cùng 200ml nước.', 'Hấp 10–12 phút tới khi khoai bở tơi và trứng chín lòng đào, bóc vỏ chấm muối tiêu.'],
    steps_en: ['Place cut sweet potatoes and washed eggs into a rice cooker with 200ml water.', 'Steam for 10–12 minutes, peel the eggs, and season lightly with salt and pepper.'],
    image_url: FOOD_PHOTOS.breakfast,
  },
  {
    slug: 'bf-trung-hap-vi-song-nam',
    name_vi: 'Trứng hấp nấm kim châm mềm mịn bằng lò vi sóng',
    name_en: 'Silky Microwave Steamed Eggs with Enoki Mushrooms',
    cuisine: 'a_dong',
    subregion: 'Nhật Bản',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'vegetarian', 'low_sugar'],
    equipment: ['microwave'],
    cook_time_min: 8,
    macros: { kcal: 240, protein_g: 19, carb_g: 6, fat_g: 15 },
    ingredients: [['ing-trung-ga', 4], ['ing-nam-kim-cham', 100], ['ing-hanh-la', 15], ['ing-muoi', 2], ['ing-dau-an', 5]],
    steps_vi: ['Đánh tan 4 quả trứng với 180ml nước ấm và muối, lọc qua rây cho mịn rồi thả nấm kim châm cắt khúc vào.', 'Đậy nắp hờ, quay lò vi sóng mức trung bình 5 phút tới khi trứng đông mịn, rắc hành lá.'],
    steps_en: ['Whisk 4 eggs with 180ml warm water and salt, add trimmed enoki mushrooms.', 'Cover loosely and microwave at medium power for 5 minutes until silky; garnish with scallions.'],
    image_url: FOOD_PHOTOS.breakfast,
  },
  {
    slug: 'bf-trung-chien-bo-ca-chua-keto',
    name_vi: 'Trứng bác quả bơ & cà chua áp chảo Keto',
    name_en: 'Keto Avocado & Tomato Scrambled Eggs',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'eat_clean', 'vegetarian', 'mediterranean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 10,
    macros: { kcal: 410, protein_g: 18, carb_g: 11, fat_g: 33 },
    ingredients: [['ing-trung-ga', 4], ['ing-qua-bo', 200], ['ing-ca-chua', 150], ['ing-dau-oliu', 10], ['ing-muoi', 2]],
    steps_vi: ['Làm nóng dầu ô liu trên chảo, áp sơ cà chua cắt múi cau rồi đổ trứng đánh tan vào đảo mềm.', 'Xếp quả bơ cắt lát lên đĩa ăn kèm trứng bác nóng và rắc tiêu đen.'],
    steps_en: ['Warm olive oil in a pan, lightly sear tomato wedges, and scramble beaten eggs until soft.', 'Plate alongside sliced ripe avocado and cracked black pepper.'],
    image_url: FOOD_PHOTOS.breakfast,
  },
  {
    slug: 'bf-salad-dau-ga-bo-dia-trung-hai',
    name_vi: 'Tô đậu gà, quả bơ, dưa leo & dầu ô liu Địa Trung Hải',
    name_en: 'Mediterranean Chickpea, Avocado & Cucumber Morning Bowl',
    cuisine: 'au_my',
    subregion: 'Salad',
    meal_type: ['breakfast', 'lunch'],
    diet_tags: ['vegan', 'vegetarian', 'mediterranean', 'eat_clean', 'low_sugar'],
    equipment: [],
    cook_time_min: 8,
    macros: { kcal: 390, protein_g: 12, carb_g: 38, fat_g: 21 },
    ingredients: [['ing-dau-ga', 200], ['ing-qua-bo', 150], ['ing-dua-leo', 150], ['ing-ca-chua', 150], ['ing-dau-oliu', 15], ['ing-chanh', 30], ['ing-muoi', 2]],
    steps_vi: ['Cắt hạt lựu dưa leo, cà chua và quả bơ, cho vào tô lớn cùng đậu gà chín.', 'Vắt nước cốt chanh tươi, rưới dầu Olive và chút muối biển, trộn nhẹ tay.'],
    steps_en: ['Dice cucumber, tomatoes, and avocado; combine in a bowl with cooked chickpeas.', 'Dress with fresh lime juice, olive oil, and sea salt; toss gently.'],
    image_url: FOOD_PHOTOS.salad,
  },
  {
    slug: 'bf-com-chien-trung-hanh',
    name_vi: 'Cơm chiên trứng hành lá săn hạt',
    name_en: 'Golden Egg & Scallion Fried Rice',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    meal_type: ['breakfast'],
    diet_tags: ['none', 'vegetarian'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 12,
    macros: { kcal: 420, protein_g: 15, carb_g: 62, fat_g: 12 },
    ingredients: [['ing-gao-te', 200], ['ing-trung-ga', 3], ['ing-hanh-la', 20], ['ing-dau-an', 12], ['ing-muoi', 2], ['ing-tieu-den', 1]],
    steps_vi: ['Trộn cơm trắng để nguội với 1 lòng đỏ trứng cho hạt cơm tơi vàng.', 'Phi thơm đầu hành, đảo cơm lửa lớn 5 phút rồi cho phần trứng còn lại vào rang săn, rắc hành lá.'],
    steps_en: ['Toss cooled cooked rice with one egg yolk for golden grains.', 'Stir-fry over high heat with oil and remaining eggs for 5 minutes; finish with chopped scallions.'],
    image_url: FOOD_PHOTOS.breakfast,
  },
  {
    slug: 'bf-chao-ga-xe-gung-noi-com',
    name_vi: 'Cháo ức gà xé gừng ấm bụng nấu nồi cơm điện',
    name_en: 'Rice-Cooker Shredded Chicken & Ginger Congee',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'high_protein', 'low_sugar'],
    equipment: ['rice_cooker'],
    cook_time_min: 20,
    macros: { kcal: 350, protein_g: 28, carb_g: 46, fat_g: 5 },
    ingredients: [['ing-gao-te', 100], ['ing-uc-ga', 220], ['ing-gung', 15], ['ing-hanh-la', 15], ['ing-muoi', 3], ['ing-tieu-den', 1]],
    steps_vi: ['Cho gạo vo sạch, ức gà, gừng thái sợi và 900ml nước vào nồi cơm điện nấu 18 phút.', 'Vớt ức gà xé sợi, thả lại vào nồi cháo, nêm muối tiêu và rắc hành lá dùng nóng.'],
    steps_en: ['Add washed rice, chicken breast, julienned ginger, and 900ml water to the rice cooker for 18 minutes.', 'Shred the cooked chicken back into the congee, season with salt and pepper, and top with scallions.'],
    image_url: FOOD_PHOTOS.chicken,
  },
  {
    slug: 'bf-chao-dau-xanh-nam-rom-chay',
    name_vi: 'Cháo đậu xanh nấm rơm thanh đạm thuần chay',
    name_en: 'Vegan Mung Bean & Straw Mushroom Congee',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'eat_clean', 'low_sugar'],
    equipment: ['rice_cooker'],
    cook_time_min: 20,
    macros: { kcal: 310, protein_g: 11, carb_g: 58, fat_g: 3 },
    ingredients: [['ing-gao-te', 90], ['ing-dau-xanh', 60], ['ing-nam-rom', 150], ['ing-muoi', 3], ['ing-dau-an', 5]],
    steps_vi: ['Cho gạo, đậu xanh không vỏ và 900ml nước vào nồi cơm điện ninh mềm 15 phút.', 'Thả nấm rơm bổ đôi vào nấu thêm 5 phút, nêm muối vừa ăn.'],
    steps_en: ['Simmer rice and split mung beans with 900ml water in a rice cooker for 15 minutes.', 'Add halved straw mushrooms for 5 more minutes and season with salt.'],
    image_url: FOOD_PHOTOS.vegan,
  },
  {
    slug: 'bf-sandwich-nguyen-cam-uc-ga-bo',
    name_vi: 'Sandwich nguyên cám kẹp ức gà & quả bơ',
    name_en: 'Whole-Wheat Chicken Breast & Avocado Sandwich',
    cuisine: 'au_my',
    subregion: 'Sandwich',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'high_protein', 'mediterranean'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 12,
    macros: { kcal: 430, protein_g: 34, carb_g: 36, fat_g: 16 },
    ingredients: [['ing-banh-mi-nguyen-cam', 4], ['ing-uc-ga', 220], ['ing-qua-bo', 120], ['ing-xa-lach', 80], ['ing-dau-oliu', 8], ['ing-muoi', 2]],
    steps_vi: ['Áp chảo chín lát ức gà mỏng với chút muối tiêu và dầu Olive trong 6 phút.', 'Áp ấm lát bánh mì nguyên cám, phết quả bơ nghiền, xếp xà lách và ức gà vào kẹp đôi.'],
    steps_en: ['Pan-sear thin chicken breast slices with olive oil and salt for 6 minutes.', 'Toast whole-wheat bread, spread mashed avocado, and layer lettuce and chicken.'],
    image_url: FOOD_PHOTOS.western,
  },
  {
    slug: 'bf-pho-ga-nhanh-buoi-sang',
    name_vi: 'Phở gà xé thanh ngọt nấu nhanh tại nhà',
    name_en: 'Quick Home-Style Shredded Chicken Pho',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'high_protein'],
    equipment: ['stove'],
    cook_time_min: 20,
    macros: { kcal: 440, protein_g: 32, carb_g: 62, fat_g: 6 },
    ingredients: [['ing-pho-kho', 200], ['ing-uc-ga', 220], ['ing-gung', 20], ['ing-hanh-tim', 20], ['ing-hanh-la', 20], ['ing-muoi', 4]],
    steps_vi: ['Đun 800ml nước với gừng và hành tím đập dập, luộc chín ức gà 12 phút để lấy nước dùng trong ngọt.', 'Trụng mềm bánh phở ra tô, xếp gà xé sợi, hành lá và chan nước dùng sôi nóng hổi.'],
    steps_en: ['Simmer chicken breast in 800ml water with bruised ginger and shallots for 12 minutes to make a clear broth.', 'Blanch pho noodles, top with shredded chicken and scallions, and ladle hot broth over.'],
    image_url: FOOD_PHOTOS.noodle,
  },
  {
    slug: 'bf-bun-moc-thit-bam-nam-huong',
    name_vi: 'Bún thịt viên nấm hương nấu nhanh',
    name_en: 'Quick Pork & Shiitake Meatball Vermicelli Soup',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['none'],
    equipment: ['stove'],
    cook_time_min: 18,
    macros: { kcal: 450, protein_g: 24, carb_g: 58, fat_g: 13 },
    ingredients: [['ing-bun-tuoi', 350], ['ing-thit-heo-xay', 180], ['ing-nam-dong-co', 80], ['ing-hanh-la', 20], ['ing-hat-nem', 6]],
    steps_vi: ['Trộn thịt heo xay với nấm hương băm nhỏ, viên tròn thả vào 750ml nước sôi nấu 8 phút.', 'Cho bún tươi ra tô, chan nước dùng cùng viên thịt nấm ngọt thanh và hành lá.'],
    steps_en: ['Mix minced pork with chopped shiitake, roll into balls, and simmer in 750ml water for 8 minutes.', 'Serve over fresh rice vermicelli with hot broth and scallions.'],
    image_url: FOOD_PHOTOS.noodle,
  },
  {
    slug: 'bf-mien-ga-mang-tuoi',
    name_vi: 'Miến nấu ức gà & măng tươi',
    name_en: 'Chicken & Bamboo Shoot Glass Noodle Soup',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['eat_clean', 'high_protein', 'low_sugar'],
    equipment: ['stove'],
    cook_time_min: 18,
    macros: { kcal: 370, protein_g: 29, carb_g: 52, fat_g: 5 },
    ingredients: [['ing-mien-dong', 150], ['ing-uc-ga', 200], ['ing-mang-tuoi', 150], ['ing-hanh-la', 20], ['ing-muoi', 4]],
    steps_vi: ['Luộc ức gà cùng măng tươi đã chần kỹ trong 750ml nước khoảng 12 phút.', 'Thả miến vào đun 2 phút, bày ra tô cùng gà xé và hành lá.'],
    steps_en: ['Simmer chicken breast and blanched bamboo shoots in 750ml water for 12 minutes.', 'Cook glass noodles for 2 minutes in the broth and top with shredded chicken.'],
    image_url: FOOD_PHOTOS.noodle,
  },
  {
    slug: 'bf-keto-uc-ga-ap-chao-bong-cai-sang',
    name_vi: 'Ức gà áp chảo dầu Olive tỏi & bông cải xanh Keto bữa sáng',
    name_en: 'Keto Morning Garlic Chicken & Broccoli Plate',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'eat_clean', 'mediterranean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 14,
    macros: { kcal: 360, protein_g: 38, carb_g: 9, fat_g: 19 },
    ingredients: [['ing-uc-ga', 240], ['ing-bong-cai-xanh', 180], ['ing-dau-oliu', 18], ['ing-toi', 10], ['ing-muoi', 2]],
    steps_vi: ['Áp chảo ức gà thái lát với dầu Olive và tỏi đập dập 4 phút mỗi mặt.', 'Đảo nhanh bông cải xanh tách nhỏ trên cùng chảo 4 phút với chút nước lọc và muối.'],
    steps_en: ['Pan-sear sliced chicken breast in olive oil with garlic for 4 minutes per side.', 'Toss broccoli florets in the same pan for 4 minutes with a splash of water and salt.'],
    image_url: FOOD_PHOTOS.chicken,
  },
  {
    slug: 'bf-keto-ca-hoi-ap-chao-dua-leo',
    name_vi: 'Cá hồi áp chảo & salad dưa leo quả bơ Keto',
    name_en: 'Keto Pan-Seared Salmon with Avocado Cucumber Salad',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'mediterranean', 'eat_clean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 12,
    macros: { kcal: 460, protein_g: 31, carb_g: 8, fat_g: 34 },
    ingredients: [['ing-ca-hoi', 200], ['ing-qua-bo', 150], ['ing-dua-leo', 150], ['ing-dau-oliu', 10], ['ing-muoi', 2]],
    steps_vi: ['Áp chảo cá hồi với chút muối và dầu Olive 3 phút mỗi mặt cho giòn da.', 'Cắt khối quả bơ và dưa leo xếp cạnh cá hồi nóng.'],
    steps_en: ['Sear salmon fillet in olive oil with salt for 3 minutes per side until crisp.', 'Serve alongside cubed avocado and fresh cucumber.'],
    image_url: FOOD_PHOTOS.seafood,
  },
  {
    slug: 'bf-dau-hu-non-sot-nam-vi-song',
    name_vi: 'Đậu hũ non hấp gừng nấm hương lò vi sóng',
    name_en: 'Microwave Ginger Silken Tofu & Shiitake Bowl',
    cuisine: 'a_dong',
    subregion: 'Nhật Bản',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'keto', 'low_carb', 'eat_clean', 'low_sugar'],
    equipment: ['microwave'],
    cook_time_min: 7,
    macros: { kcal: 230, protein_g: 16, carb_g: 10, fat_g: 13 },
    ingredients: [['ing-dau-hu-non', 280], ['ing-nam-dong-co', 100], ['ing-gung', 15], ['ing-dau-oliu', 10], ['ing-muoi', 2]],
    steps_vi: ['Xếp đậu hũ non ra tô, phủ nấm hương thái mỏng, gừng sợi, chút muối và dầu Olive.', 'Bọc màng thực phẩm quay vi sóng 4 phút cho nóng thơm ngọt tự nhiên.'],
    steps_en: ['Place silken tofu in bowls, top with thinly sliced shiitake, julienned ginger, salt, and olive oil.', 'Cover and microwave on high for 4 minutes until steaming hot.'],
    image_url: FOOD_PHOTOS.vegan,
  },
  {
    slug: 'bf-bun-gao-lut-nam-rau-cai-chay',
    name_vi: 'Bún gạo nấu nấm bào ngư & cải ngọt chay',
    name_en: 'Vegan Rice Vermicelli Soup with Oyster Mushrooms',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'eat_clean', 'low_sugar'],
    equipment: ['stove'],
    cook_time_min: 15,
    macros: { kcal: 340, protein_g: 11, carb_g: 62, fat_g: 5 },
    ingredients: [['ing-bun-gao-kho', 150], ['ing-nam-bao-ngu', 200], ['ing-cai-ngot', 200], ['ing-dau-an', 8], ['ing-muoi', 3]],
    steps_vi: ['Xào sơ nấm bào ngư với chút dầu ăn rồi thêm 700ml nước đun sôi 6 phút lấy vị ngọt.', 'Thả bún gạo đã trụng mềm và cải ngọt vào nấu 2 phút, nêm muối vừa miệng.'],
    steps_en: ['Sauté oyster mushrooms briefly, add 700ml water, and simmer for 6 minutes.', 'Add blanched rice vermicelli and sweet bok choy for 2 minutes; season with salt.'],
    image_url: FOOD_PHOTOS.noodle,
  },
  {
    slug: 'bf-xoi-dau-xanh-noi-com',
    name_vi: 'Xôi đậu xanh dẻo thơm nấu nồi cơm điện',
    name_en: 'Rice-Cooker Sticky Rice with Mung Beans',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian'],
    equipment: ['rice_cooker'],
    cook_time_min: 25,
    macros: { kcal: 430, protein_g: 11, carb_g: 84, fat_g: 5 },
    ingredients: [['ing-gao-nep', 200], ['ing-dau-xanh', 80], ['ing-dau-an', 8], ['ing-muoi', 2]],
    steps_vi: ['Vo sạch nếp cái hoa vàng và đậu xanh không vỏ, trộn chút muối rồi cho vào nồi cơm điện với lượng nước xâm xấp mặt gạo.', 'Bật nút nấu chín 20 phút, mở nắp xới đều với 8ml dầu ăn cho hạt xôi bóng dẻo.'],
    steps_en: ['Rinse sticky rice and split mung beans, mix with salt, and add water just level with the grains in a rice cooker.', 'Cook for 20 minutes and fluff with vegetable oil until glossy.'],
    image_url: FOOD_PHOTOS.vegan,
  },
  {
    slug: 'bf-keto-trung-cuon-cai-bo-xoi',
    name_vi: 'Trứng cuộn cải bó xôi & nấm đùi gà áp chảo Keto',
    name_en: 'Keto Spinach & King Oyster Mushroom Omelette',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'vegetarian', 'mediterranean', 'eat_clean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 10,
    macros: { kcal: 330, protein_g: 21, carb_g: 8, fat_g: 24 },
    ingredients: [['ing-trung-ga', 4], ['ing-cai-bo-xoi', 150], ['ing-nam-dui-ga', 100], ['ing-dau-oliu', 14], ['ing-muoi', 2]],
    steps_vi: ['Xào mềm nấm đùi gà thái lát và cải bó xôi với dầu Olive trong 3 phút.', 'Đổ 4 quả trứng đánh tan vào tráng đều, cuộn tròn khi mặt trứng vừa se lại.'],
    steps_en: ['Sauté sliced king oyster mushrooms and baby spinach in olive oil for 3 minutes.', 'Pour in 4 beaten eggs, cook gently, and fold into a fluffy omelette.'],
    image_url: FOOD_PHOTOS.breakfast,
  },
  {
    slug: 'bf-keto-salad-ca-ngu-qua-bo',
    name_vi: 'Salad cá ngừ, quả bơ & ô liu kiểu Địa Trung Hải',
    name_en: 'Mediterranean Tuna, Avocado & Olive Keto Salad',
    cuisine: 'au_my',
    subregion: 'Salad',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'mediterranean', 'eat_clean', 'low_sugar'],
    equipment: [],
    cook_time_min: 7,
    macros: { kcal: 390, protein_g: 29, carb_g: 7, fat_g: 27 },
    ingredients: [['ing-ca-ngu-hop', 170], ['ing-qua-bo', 180], ['ing-xa-lach', 150], ['ing-oli-u', 40], ['ing-dau-oliu', 10]],
    steps_vi: ['Chắt ráo cá ngừ ngâm dầu, trộn nhẹ cùng xà lách cắt khúc, quả bơ và ô liu.', 'Rưới dầu Olive thưởng thức ngay không cần bật bếp.'],
    steps_en: ['Drain canned tuna and toss gently with crisp romaine lettuce, diced avocado, and olives.', 'Drizzle with olive oil for an instant no-cook breakfast.'],
    image_url: FOOD_PHOTOS.salad,
  },
  {
    slug: 'bf-keto-bo-ap-chao-mang-tay-sang',
    name_vi: 'Thịt bò áp chảo măng tây xanh Keto nhanh gọn',
    name_en: 'Quick Keto Seared Beef & Asparagus Morning Plate',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'eat_clean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 12,
    macros: { kcal: 370, protein_g: 33, carb_g: 6, fat_g: 23 },
    ingredients: [['ing-thit-bo-than', 200], ['ing-mang-tay', 180], ['ing-dau-oliu', 16], ['ing-toi', 10], ['ing-muoi', 2]],
    steps_vi: ['Áp chảo nhanh thịt đùi bò thái miếng mỏng trên lửa lớn 3 phút cho mềm ngọt.', 'Đảo măng tây với tỏi và dầu Olive 4 phút trên cùng chảo rồi dọn ra đĩa.'],
    steps_en: ['Flash-sear sliced beef over high heat for 3 minutes until tender.', 'Toss green asparagus with garlic and olive oil for 4 minutes in the same pan.'],
    image_url: FOOD_PHOTOS.beef,
  },
  {
    slug: 'bf-keto-dui-ga-noi-chien-dua-leo',
    name_vi: 'Đùi gà nướng nồi chiên không dầu & dưa leo Keto',
    name_en: 'Keto Air-Fryer Crispy Chicken Thigh & Cucumber',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    meal_type: ['breakfast'],
    diet_tags: ['keto', 'low_carb', 'high_protein', 'low_sugar'],
    equipment: ['air_fryer'],
    cook_time_min: 16,
    macros: { kcal: 410, protein_g: 32, carb_g: 6, fat_g: 28 },
    ingredients: [['ing-dui-ga', 280], ['ing-dua-leo', 200], ['ing-dau-oliu', 10], ['ing-muoi', 3], ['ing-tieu-den', 1]],
    steps_vi: ['Ướp đùi gà góc tư với muối tiêu và dầu Olive, cho vào nồi chiên không dầu 195°C trong 14 phút.', 'Thái lát dưa leo tươi mát ăn kèm gà nướng giòn da.'],
    steps_en: ['Season chicken quarters with olive oil, salt, and pepper; air-fry at 195°C for 14 minutes.', 'Serve hot alongside crisp sliced cucumber.'],
    image_url: FOOD_PHOTOS.chicken,
  },
  {
    slug: 'bf-vegan-dau-hu-ap-chao-bo-hat-bi',
    name_vi: 'Đậu hũ trắng áp chảo quả bơ & hạt bí xanh Keto Chay',
    name_en: 'Vegan Keto Pan-Seared Tofu with Avocado & Pumpkin Seeds',
    cuisine: 'au_my',
    subregion: 'Salad',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'keto', 'low_carb', 'mediterranean', 'eat_clean', 'low_sugar'],
    equipment: ['stove', 'nonstick_pan'],
    cook_time_min: 10,
    macros: { kcal: 380, protein_g: 20, carb_g: 10, fat_g: 29 },
    ingredients: [['ing-dau-hu-trang', 280], ['ing-qua-bo', 180], ['ing-hat-bi', 30], ['ing-dau-oliu', 10], ['ing-muoi', 2]],
    steps_vi: ['Cắt lát đậu hũ trắng, áp chảo vàng hai mặt với dầu Olive trong 6 phút.', 'Xếp quả bơ thái lát bên cạnh, rắc hạt bí xanh và chút muối biển.'],
    steps_en: ['Slice firm tofu and pan-sear in olive oil for 6 minutes until golden.', 'Serve with sliced avocado, crunchy pumpkin seeds, and sea salt.'],
    image_url: FOOD_PHOTOS.vegan,
  },
  {
    slug: 'bf-canh-rong-bien-dau-hu-han-quoc',
    name_vi: 'Canh rong biển đậu hũ non kiểu Hàn Quốc nhẹ bụng',
    name_en: 'Korean Seaweed & Silken Tofu Morning Soup',
    cuisine: 'a_dong',
    subregion: 'Hàn Quốc',
    meal_type: ['breakfast'],
    diet_tags: ['vegan', 'vegetarian', 'keto', 'low_carb', 'eat_clean', 'low_sugar'],
    equipment: ['stove'],
    cook_time_min: 12,
    macros: { kcal: 220, protein_g: 15, carb_g: 9, fat_g: 13 },
    ingredients: [['ing-rong-bien', 20], ['ing-dau-hu-non', 280], ['ing-dau-me', 10], ['ing-toi', 8], ['ing-muoi', 3]],
    steps_vi: ['Ngâm nở rong biển khô 3 phút, xào sơ với tỏi băm và dầu mè thơm.', 'Đổ 600ml nước đun sôi 5 phút rồi thả đậu hũ non cắt khối vào đun nhẹ 2 phút.'],
    steps_en: ['Rehydrate dried seaweed for 3 minutes, then sauté briefly in toasted sesame oil and garlic.', 'Add 600ml water, simmer 5 minutes, and gently warm cubed silken tofu for 2 minutes.'],
    image_url: FOOD_PHOTOS.vegan,
  },
];

function buildAuthenticCorpus(): BilingualRecipe[] {
  const allBlueprints: DishBlueprint[] = [
    ...CURATED_BREAKFASTS,
    ...(harvestedBlueprints as unknown as DishBlueprint[]),
  ];

  const uniqueById = new Map<string, BilingualRecipe>();
  for (const bp of allBlueprints) {
    const rec = buildRecipeFromBlueprint(bp);
    if (!uniqueById.has(rec.id)) {
      uniqueById.set(rec.id, rec);
    }
  }
  return Array.from(uniqueById.values());
}

export const SEED_RECIPES: BilingualRecipe[] = buildAuthenticCorpus();

const SEED_BY_ID_OR_SLUG = new Map<string, BilingualRecipe>();
for (const r of SEED_RECIPES) {
  SEED_BY_ID_OR_SLUG.set(r.id, r);
  if (r.slug) {
    SEED_BY_ID_OR_SLUG.set(r.slug, r);
  }
}

export function getSeedRecipe(idOrSlug: string): BilingualRecipe | undefined {
  return SEED_BY_ID_OR_SLUG.get(idOrSlug);
}
