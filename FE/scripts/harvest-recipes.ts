/**
 * Savory AI Culinary Harvester (`FE/scripts/harvest-recipes.ts`)
 *
 * Dùng OpenAI `gpt-4o-mini` Structured Outputs (chạy song song theo batch) để thu thập & chuẩn hóa
 * ~480-520 công thức món ăn CÓ THẬT, NỔI TIẾNG, ĐA DẠNG trải đều khắp toàn bộ 11 phân vùng trên UI:
 *   - Việt Nam : Miền Bắc, Miền Trung, Miền Nam
 *   - Á Đông   : Hàn Quốc, Nhật Bản, Thái Lan, Trung Hoa
 *   - Âu – Mỹ  : Mì Ý, Áp chảo, Salad, Sandwich
 *   - Phủ đủ cả Bữa sáng / Bữa trưa / Bữa tối & 9 chế độ ăn (none, eat_clean, high_protein,
 *     vegetarian, vegan, keto, low_carb, mediterranean, low_sugar).
 *
 * Mọi nguyên liệu đều bị khóa chặt vào `INGREDIENT_CATALOG` (`g / ml / cái`) để tính giỏ hàng
 * Co.op Online & GO! chính xác 100%, lưu ra `FE/lib/ai/harvested-recipes.json`.
 *
 * Chạy:
 *   cd FE && npx tsx --env-file=.env.local scripts/harvest-recipes.ts
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { INGREDIENT_CATALOG, getCatalogIngredient } from '@/lib/ai/dietary-catalog';
import { matchIngredientNameToCatalog } from '@/lib/ai/cost';
import { toAsciiSearchKey } from '@/lib/ai/normalize';

const HarvestedDishSchema = z.object({
  name_vi: z.string().min(4),
  name_en: z.string().min(4),
  meal_type: z.array(z.enum(['breakfast', 'lunch', 'dinner'])).min(1),
  diet_tags: z.array(
    z.enum([
      'none',
      'eat_clean',
      'high_protein',
      'vegetarian',
      'vegan',
      'keto',
      'low_carb',
      'mediterranean',
      'low_sugar',
    ]),
  ),
  equipment: z
    .array(
      z.enum([
        'stove',
        'rice_cooker',
        'air_fryer',
        'nonstick_pan',
        'microwave',
        'oven',
        'blender',
        'pressure_cooker',
        'electric_pot',
        'steamer',
      ]),
    )
    .min(1),
  cook_time_min: z.number().int().min(7).max(55),
  macros: z.object({
    kcal: z.number().int().min(180).max(850),
    protein_g: z.number().int().min(6).max(65),
    carb_g: z.number().int().min(2).max(110),
    fat_g: z.number().int().min(3).max(55),
  }),
  photo_category: z.enum([
    'pho_noodle_soup',
    'dry_noodles',
    'vietnamese_rice',
    'braised_meat',
    'braised_fish',
    'stir_fry_greens',
    'clear_soup',
    'korean_bowl',
    'kimchi_stew',
    'japanese_bowl',
    'salmon_dish',
    'thai_dish',
    'chinese_stirfry',
    'pasta',
    'pan_seared_steak',
    'grilled_chicken',
    'fresh_salad',
    'sandwich_toast',
    'oatmeal_bowl',
    'tofu_vegan',
    'egg_dish',
    'seafood_dish',
  ]),
  ingredients: z
    .array(
      z.object({
        slug: z.string().min(4),
        qty_for_2_servings: z.number().positive(),
      }),
    )
    .min(3)
    .max(9),
  steps_vi: z.array(z.string().min(15)).min(3).max(4),
  steps_en: z.array(z.string().min(15)).min(3).max(4),
});

const BatchHarvestSchema = z.object({
  dishes: z.array(HarvestedDishSchema),
});

export interface HarvestedBlueprintRecord {
  slug: string;
  name_vi: string;
  name_en: string;
  cuisine: 'viet_nam' | 'a_dong' | 'au_my';
  subregion: string;
  meal_type: ('breakfast' | 'lunch' | 'dinner')[];
  diet_tags: string[];
  equipment: string[];
  cook_time_min: number;
  macros: { kcal: number; protein_g: number; carb_g: number; fat_g: number };
  ingredients: [string, number][];
  steps_vi: string[];
  steps_en: string[];
  image_url: string;
}

const PHOTO_URLS: Record<z.infer<typeof HarvestedDishSchema>['photo_category'], string> = {
  pho_noodle_soup: '/assets/food/pho.jpg',
  dry_noodles: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  vietnamese_rice: '/assets/food/comnha.jpg',
  braised_meat: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
  braised_fish: '/assets/food/cakho.jpg',
  stir_fry_greens: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
  clear_soup: '/assets/food/canhchua.jpg',
  korean_bowl: '/assets/food/bibimbap.jpg',
  kimchi_stew: 'https://images.unsplash.com/photo-1583224964978-2257b960c3d3?auto=format&fit=crop&w=900&q=80',
  japanese_bowl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80',
  salmon_dish: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=80',
  thai_dish: 'https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=900&q=80',
  chinese_stirfry: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=900&q=80',
  pasta: '/assets/food/miy.jpg',
  pan_seared_steak: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=900&q=80',
  grilled_chicken: '/assets/food/ga.jpg',
  fresh_salad: '/assets/food/salad.jpg',
  sandwich_toast: '/assets/food/banhmi.jpg',
  oatmeal_bowl: '/assets/food/yenmach.jpg',
  tofu_vegan: '/assets/food/dauphu.jpg',
  egg_dish: '/assets/food/trung.jpg',
  seafood_dish: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
};

interface HarvestBatchSpec {
  id: string;
  cuisine: 'viet_nam' | 'a_dong' | 'au_my';
  subregion: string;
  count: number;
  theme: string;
}

const HARVEST_BATCHES: HarvestBatchSpec[] = [
  // === VIỆT NAM (Miền Bắc / Miền Trung / Miền Nam) ===
  {
    id: 'vn-bac-1',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    count: 20,
    theme: 'Authentic Northern Vietnamese family lunches & dinners (e.g., Bún chả Hà Nội, Chả cá thì là, Thịt ba chỉ rang cháy cạnh, Gà rang gừng, Bò xào cần tỏi, Cá chép/điêu hồng om dưa, Đậu phụ sốt cà chua hành hoa, Canh sườn nấu chua, Trứng đúc thịt, Bắp cải cuộn thịt hấp, Nem rán nồi chiên, Miến gà nấm hương...). Every dish must have a natural, traditional Vietnamese name — NEVER mechanical templates!',
  },
  {
    id: 'vn-bac-2',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    count: 18,
    theme: 'Light, budget-friendly & healthy Northern Vietnamese home meals + breakfasts (e.g., Phở bò tái, Phở gà, Bún mọc sườn, Bún riêu cua đậu phụ, Cháo sườn non, Xôi xéo/đậu xanh ruốc gà, Canh rau ngót/cải ngọt thịt băm, Đậu phụ nhồi thịt hấp, Tôm rang thịt, Su su/đậu que xào lòng mề/thịt bò, Cá hấp gừng hành...). Include at least 6 breakfasts.',
  },
  {
    id: 'vn-trung-1',
    cuisine: 'viet_nam',
    subregion: 'Miền Trung',
    count: 20,
    theme: 'Authentic Central Vietnamese dishes (e.g., Bún bò Huế, Mì Quảng gà tôm, Cơm gà Hội An, Cá nục/cá thu kho tiêu ớt, Gà kho sả nghệ, Thịt heo luộc cuốn bánh tráng rau sống, Bún cá dầm nha trang, Tôm rim mặn ngọt Đà Nẵng, Mực xào thơm cần, Bò xào sả ớt, Canh bầu nấu tôm tươi, Canh khổ qua nhồi thịt...). Include 5 breakfasts.',
  },
  {
    id: 'vn-trung-2',
    cuisine: 'viet_nam',
    subregion: 'Miền Trung',
    count: 16,
    theme: 'Everyday Central Vietnamese home-style & vegetarian/pescatarian dishes (e.g., Đậu hũ kho sả ớt, Cá basa kho nghệ, Canh chua cá điêu hồng kiểu Trung, Nấm đùi gà kho tiêu, Bún mắm nêm thịt quay/heo luộc, Bánh canh chả cá/tôm, Rau muống xào tỏi ăn kèm cá rim, Gỏi gà bắp cải rau răm, Cháo cá thu/cá lóc...).',
  },
  {
    id: 'vn-nam-1',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    count: 22,
    theme: 'Classic Southern Vietnamese cơm nhà & signature dishes (e.g., Thịt kho tàu trứng gà nước dừa, Cá basa kho tộ tiêu xanh, Canh chua cá điêu hồng bông điên điển/dứa cà, Cơm tấm sườn nướng mật ong, Sườn non ram mặn ngọt, Gà kho gừng miền Nam, Bò lúc lắc khoai tây, Hủ tiếu Nam Vang, Bún thịt nướng chả giò, Khổ qua xào trứng, Đậu hũ nhồi thịt sốt cà, Tôm thẻ tàu xì/ram thịt...). Include 5 breakfasts.',
  },
  {
    id: 'vn-nam-2',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    count: 18,
    theme: 'Light, quick <=25 min Southern Vietnamese meals, soups & stir-fries (e.g., Canh bí đỏ thịt bằm, Canh mồng tơi/cải xanh nấu tôm, Mướp/bầu xào trứng hoặc tép, Cá điêu hồng chưng tương bún tàu, Đùi gà rô ti, Bún gạo xào Singapore/chay, Bánh mì xíu mại trứng, Cháo trắng cá kho, Đậu que xào thịt bò, Đậu hũ chiên sả ớt...).',
  },

  // === Á ĐÔNG (Hàn Quốc / Nhật Bản / Thái Lan / Trung Hoa) ===
  {
    id: 'asian-kr-1',
    cuisine: 'a_dong',
    subregion: 'Hàn Quốc',
    count: 20,
    theme: 'Authentic Korean home-cooking & street classics (e.g., Cơm trộn Hàn Quốc Bibimbap bò, Thịt bò xào Bulgogi nấm, Canh Kim chi đậu hũ thịt ba chỉ Kimchi-jjigae, Miến trộn Hàn Quốc Japchae, Gà xào bắp cải cay Dakgalbi, Đậu hũ non hầm cay hải sản Sundubu-jjigae, Cơm cuộn rong biển Kimbap, Cơm chiên Kim chi trứng ốp la, Thịt ba chỉ nướng cuốn xà lách Samgyeopsal, Canh rong biển thịt bò Miyeok-guk...). Include 4 breakfasts.',
  },
  {
    id: 'asian-kr-2',
    cuisine: 'a_dong',
    subregion: 'Hàn Quốc',
    count: 16,
    theme: 'Healthy, high-protein, vegetarian & quick Korean dishes (e.g., Đậu hũ áp chảo sốt tương mè Dubu-jorim, Cá thu/cá basa kho củ cải cay Hàn Quốc, Ức gà sốt cay ngọt Gochujang, Trứng hấp Hàn Quốc Gyeran-jjim, Mì lạnh trộn cay nhẹ Bibim-guksu, Canh giá đỗ thanh mát Kongnamul-guk, Nấm đùi gà nướng sốt BBQ Hàn, Cháo gà nấm kiểu Hàn...).',
  },
  {
    id: 'asian-jp-1',
    cuisine: 'a_dong',
    subregion: 'Nhật Bản',
    count: 20,
    theme: 'Authentic Japanese home-style Ichiju-Sansai & Donburi (e.g., Cơm bò hầm hành tây Gyudon, Cơm gà nấu trứng Oyakodon, Cá hồi áp chảo sốt Teriyaki, Thịt heo xào gừng Shogayaki, Cơm cà ri Nhật Bản gà/heo, Mì Udon nước dùng thanh ngọt thịt bò, Mì xào Yakisoba tôm thịt, Gà nướng sốt Teriyaki bông cải, Súp Miso đậu hũ non rong biển, Trứng cuộn Nhật Tamagoyaki ăn sáng, Cơm nắm cá hồi Onigiri...). Include 5 breakfasts.',
  },
  {
    id: 'asian-jp-2',
    cuisine: 'a_dong',
    subregion: 'Nhật Bản',
    count: 16,
    theme: 'Lean Eat-Clean, Keto, Pescatarian & Vegan Japanese dishes (e.g., Đậu hũ lạnh Hiyayakko sốt gừng hành, Cá thu/cá hồi nướng muối Shioyaki, Salad rong biển dưa leo sốt mè, Đậu nành Edamame/Đậu hũ sốt Miso, Bò cuộn nấm kim châm áp chảo, Lẩu/Canh đậu hũ nấm thanh đạm Yudofu, Bún Soba/Mì lạnh trộn sốt mè...).',
  },
  {
    id: 'asian-th-1',
    cuisine: 'a_dong',
    subregion: 'Thái Lan',
    count: 20,
    theme: 'Authentic Thai favorites (e.g., Hủ tiếu xào Pad Thái tôm đậu phộng, Canh chua cay Tomyum tôm nấm, Thịt heo/gà băm xào húng quế Pad Kra Pao trứng ốp, Cơm chiên trái thơm kiểu Thái, Cà ri cốt dừa gà khoai lang kiểu Thái, Gỏi bò nướng chanh ớt Thái, Miến xào hải sản Thái Lan, Bún Thái chua cay, Đậu hũ xào sốt me/sả ớt kiểu Thái, Cháo gà gừng kiểu Bangkok ăn sáng...). Include 4 breakfasts.',
  },
  {
    id: 'asian-cn-1',
    cuisine: 'a_dong',
    subregion: 'Trung Hoa',
    count: 22,
    theme: 'Authentic Chinese / Cantonese / Sichuan home cooking (e.g., Đậu phụ Tứ Xuyên Mapo Tofu, Gà xào đậu phộng ớt khô Kung Pao, Trứng bác cà chua kiểu Hoa, Bò xào bông cải xanh sốt dầu hào, Cơm chiên Dương Châu tôm trứng, Cải thìa sốt nấm đông cô dầu hào, Sườn xào chua ngọt kiểu Quảng Đông, Cá điêu hồng hấp xì dầu gừng hành, Cà tím xào thịt bằm sốt tương, Mì xào thịt bò cải ngọt, Canh trứng vân mây cà chua, Cháo thịt bằm trứng...). Include 4 breakfasts.',
  },

  // === ÂU – MỸ (Mì Ý / Áp chảo / Salad / Sandwich) ===
  {
    id: 'west-pasta-1',
    cuisine: 'au_my',
    subregion: 'Mì Ý',
    count: 20,
    theme: 'Authentic Italian & Western Pasta dishes (e.g., Mì Ý sốt bò bằm Bolognese truyền thống, Mì Ý tôm tỏi ớt dầu Olive Aglio e Olio, Mì Ý ức gà sốt kem nấm tươi, Mì Ý cá hồi áp chảo sốt chanh thảo mộc, Mì Ý thịt viên sốt cà chua Marinara, Nui đút lò/xào bò lúc lắc ớt chuông, Mì Ý chay sốt cà chua đậu gà & ô liu Địa Trung Hải, Mì Ý hải sản mực tôm cà chua...).',
  },
  {
    id: 'west-pansear-1',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    count: 22,
    theme: 'Restaurant-style Western & Mediterranean Pan-Seared / Air-Fried Mains (e.g., Cá hồi áp chảo sốt bơ chanh tỏi & măng tây, Thăn bò áp chảo bơ tỏi kèm khoai tây nghiền, Ức gà áp chảo thảo mộc & bông cải xanh, Đùi gà nướng mật ong tỏi nồi chiên không dầu, Tôm thẻ áp chảo dầu Olive chanh vàng & bí ngòi, Cá basa phi lê áp chảo sốt cà chua ô liu, Sườn/Thịt vai heo áp chảo sốt táo/mật ong, Nấm đùi gà & Đậu hũ áp chảo sốt Olive tỏi...).',
  },
  {
    id: 'west-salad-1',
    cuisine: 'au_my',
    subregion: 'Salad',
    count: 20,
    theme: 'Hearty, satisfying Meal-Sized Salads (Eat Clean, Keto, Mediterranean, High-Protein, Vegan) (e.g., Salad Caesar ức gà nướng trứng luộc, Salad Địa Trung Hải đậu gà quả bơ & ô liu, Salad cá hồi áp chảo sốt chanh dầu Olive, Salad bò nướng tái dưa leo cà chua bi, Salad tôm luộc bơ xoài thanh mát, Salad đậu lăng khoai lang nướng ấm, Salad trứng luộc ức gà sốt mè rang, Salad đậu hũ nướng hạt bí xanh...). Include 4 light breakfasts.',
  },
  {
    id: 'west-sandwich-1',
    cuisine: 'au_my',
    subregion: 'Sandwich',
    count: 20,
    theme: 'Wholesome Western Sandwiches, Toasts & Wraps for Breakfast, Quick Lunch & Light Dinner (e.g., Sandwich nguyên cám ức gà nướng & quả bơ, Sandwich trứng bác phô mai kem, Bánh cuộn Tortilla gà áp chảo rau củ, Bánh mì nướng bơ nghiền trứng chần Avocado Toast, Sandwich cá ngừ/cá hồi dưa leo, Bánh cuộn Tortilla đậu gà sốt mè Tahini chay, Sandwich bò áp chảo hành tây, Bánh mì nướng chuối bơ đậu phộng hạt chia...). Include at least 10 breakfasts.',
  },

  // === CHUYÊN BIỆT CHO CÁC CHẾ ĐỘ ĂN KHÓ (CHAY, THUẦN CHAY, KETO, LOW-CARB) TRẢI ĐỀU CÁC VÙNG ===
  {
    id: 'special-vegan-vn',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    count: 20,
    theme: '100% Vegan & Vegetarian authentic Vietnamese dishes (NO meat, NO fish sauce `ing-nuoc-mam`, NO oyster sauce — use `ing-nuoc-tuong`, `ing-hat-nem`, `ing-muoi`): Phở chay nấm rau củ, Bún riêu chay đậu hũ cà chua, Đậu hũ kho nấm rơm/nấm đùi gà nước tương, Canh chua chay đậu hũ non thơm cà, Cà tím bung/kho tộ chay, Đậu que xào nấm, Bún xào chay rau củ, Cháo nấm đậu xanh ăn sáng, Xôi lạc/đậu xanh ăn sáng, Canh bí đỏ đậu phộng chay...',
  },
  {
    id: 'special-keto-vn-asian',
    cuisine: 'viet_nam',
    subregion: 'Miền Bắc',
    count: 20,
    theme: 'Strict Keto & Low-Carb Vietnamese & Asian dishes (NO rice, NO noodles, NO bread, NO sugar, NO potatoes — `carb_g <= 15`, tag with both `keto` and `low_carb` and `low_sugar`): Gà hấp hành gừng lá chanh, Thịt bò cuốn cải xanh chấm xì dầu, Cá điêu hồng hấp xì dầu nấm, Mực ống hấp gừng sả, Tôm hấp sả chanh, Trứng chiên thịt băm rau củ, Canh sườn non nấu cải chua/bí xanh không tinh bột, Ba chỉ heo quay giòn nồi chiên ăn kèm dưa leo, Bò lúc lắc ớt chuông bông cải (không khoai), Salad ức gà xé phay bắp cải... Include 5 keto breakfasts.',
  },
  {
    id: 'special-vegan-asian',
    cuisine: 'a_dong',
    subregion: 'Nhật Bản',
    count: 18,
    theme: '100% Vegan Asian home cooking (NO meat, NO fish, NO eggs, NO dairy, NO honey, NO fish sauce `ing-nuoc-mam`, NO oyster sauce `ing-dau-hao` — use `ing-nuoc-tuong`, `ing-miso`, `ing-dau-me`, `ing-sot-me-rang` or pure plant ingredients): Súp Miso nấm đậu hũ non, Đậu hũ Teriyaki áp chảo bông cải, Mì Udon xào nấm rau củ chay, Cơm trộn rau nấm kiểu Á chay, Đậu phụ xào nấm đông cô cải thìa, Cà ri rau củ đậu gà kiểu Nhật chay, Cháo yến mạch nấm đông cô ăn sáng... Include 5 vegan breakfasts.',
  },
  {
    id: 'special-vegan-cn-th',
    cuisine: 'a_dong',
    subregion: 'Trung Hoa',
    count: 16,
    theme: '100% Vegan Chinese & Thai plant-based favorites (NO animal products, NO `ing-nuoc-mam`, NO `ing-dau-hao` — use `ing-nuoc-tuong`, `ing-dau-me`, `ing-nuoc-cot-dua`, `ing-ot`, `ing-sa`): Đậu phụ sốt Tứ Xuyên chay nấm băm, Cà tím om tương tỏi chay, Đậu hũ xào hạt điều ớt chuông Kung Pao chay, Canh Tomyum nấm đậu hũ chay, Cà ri xanh cốt dừa đậu hũ rau củ chay, Miến xào nấm mộc nhĩ rau cải chay... Include 4 vegan breakfasts.',
  },
  {
    id: 'special-vegan-west',
    cuisine: 'au_my',
    subregion: 'Salad',
    count: 18,
    theme: '100% Vegan Western & Mediterranean meals & breakfasts (NO dairy, NO eggs, NO honey `ing-mat-ong`, NO mayo — use `ing-dau-olive`, `ing-qua-bo`, `ing-dau-ga`, `ing-dau-lang`, `ing-bo-dau-phong`, `ing-sua-hat`): Salad đậu gà nướng ớt chuông dầu Olive, Tô hạt diêm mạch/gạo lứt đậu đen quả bơ, Súp đậu lăng cà chua cà rốt Địa Trung Hải, Yến mạch ngâm sữa hạt chuối hạt chia, Bánh mì nguyên cám phết bơ đậu phộng chuối, Đậu hũ nướng thảo mộc kèm khoai lang... Include 6 vegan breakfasts.',
  },
  {
    id: 'special-keto-west',
    cuisine: 'au_my',
    subregion: 'Áp chảo',
    count: 18,
    theme: 'Strict Keto & Low-Carb Western & Mediterranean mains + breakfasts (`carb_g <= 15`, NO bread, NO pasta, NO rice, NO oats, NO potatoes, NO honey/sugar): Trứng Omelette phô mai nấm măng tây ăn sáng, Trứng bác quả bơ cá hồi áp chảo ăn sáng, Ức gà áp chảo sốt bơ tỏi bông cải xanh, Thăn bò nướng bơ thảo mộc kèm bí ngòi áp chảo, Tôm xào bơ tỏi măng tây Keto, Cá thu/cá hồi nướng dầu Olive chanh vàng, Salad bơ trứng luộc thịt ba chỉ áp chảo... Include 6 keto breakfasts.',
  },
  {
    id: 'special-breakfast-all',
    cuisine: 'viet_nam',
    subregion: 'Miền Nam',
    count: 20,
    theme: 'Diverse, quick (<=15-20 min) everyday Breakfasts (`meal_type: ["breakfast"]`) loved in Vietnam so morning meals never repeat: Bánh mì ốp la dưa leo, Cháo thịt bằm gừng ấm bụng, Hủ tiếu nấu tôm thịt nhanh buổi sáng, Bún mọc giò sống/thịt viên nhanh, Mì trứng nấu bò cải ngọt, Cơm chiên trứng hành lá nhanh, Khoai lang hấp ăn kèm trứng luộc & sữa chua, Xôi bắp/xôi đậu phộng nước cốt dừa, Sữa chua Hy Lạp yến mạch xoài hạt chia, Bánh cuộn trứng rau củ...',
  },
];

function buildCatalogPromptList(): string {
  return INGREDIENT_CATALOG.map(
    (c) => `${c.slug}: ${c.name_vi} / ${c.name_en} (unit=${c.base_unit}, cat=${c.category})`,
  ).join('\n');
}

async function harvestSingleBatch(
  openai: OpenAI,
  spec: HarvestBatchSpec,
  catalogRef: string,
): Promise<HarvestedBlueprintRecord[]> {
  const systemPrompt = [
    'You are Savory Master Chef & Nutritionist building a production culinary database.',
    `Generate EXACTLY ${spec.count} distinct, authentic, mouthwatering recipes for cuisine="${spec.cuisine}", subregion="${spec.subregion}".`,
    'CRITICAL RULES:',
    '1. EVERY dish must be a REAL, recognizable dish with an appetizing, natural name in Vietnamese (`name_vi`) and English (`name_en`). NEVER generate robotic Combinatorial names like "Cơm hấp một nồi X & Y tiện lợi"!',
    '2. Every ingredient `slug` MUST come strictly from the provided CATALOG SLUGS list. Quantities (`qty_for_2_servings`) are for 2 adult servings in the exact unit shown for that slug (`g`, `ml`, or `cái`). Realistic amounts for 2 servings: meat/fish/tofu 200-320g, vegetables 180-300g, dry rice/noodles 140-180g, eggs 2-4 cái, bread 2 cái, seasonings 3-20g/ml.',
    '3. Tag `diet_tags` accurately! E.g. `vegan` MUST NOT use meat, fish, seafood, eggs, dairy, honey (`ing-mat-ong`), fish sauce (`ing-nuoc-mam`), or oyster sauce (`ing-dau-hao`). `vegetarian` allows eggs/dairy/honey but NO meat/fish/fish sauce. `keto` and `low_carb` MUST NOT include rice, noodles, bread, oats, potatoes, corn, or >10g sugar (`macros.carb_g` <= 18 for keto, <= 30 for low_carb). `high_protein` requires `macros.protein_g >= 28`.',
    '4. Vary proteins (chicken, pork, beef, fish, shrimp, squid, eggs, tofu, mushrooms, legumes) and vary budget tiers (from ultra-affordable everyday home meals to nice weekend meals) so weekly budget optimization has rich choices.',
    '5. Write 3-4 clear, natural, chef-quality cooking steps in both `steps_vi` and `steps_en`.',
    '',
    'AVAILABLE INGREDIENT CATALOG SLUGS:',
    catalogRef,
  ].join('\n');

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const completion = await openai.chat.completions.parse({
        model: 'gpt-4o-mini',
        temperature: 0.55,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Batch "${spec.id}" (${spec.cuisine} - ${spec.subregion}, ${spec.count} dishes).\nTheme: ${spec.theme}`,
          },
        ],
        response_format: zodResponseFormat(BatchHarvestSchema, 'savory_batch_harvest'),
      });

      const parsed = completion.choices[0]?.message?.parsed;
      if (!parsed) continue;

      const validRecords: HarvestedBlueprintRecord[] = [];
      for (const d of parsed.dishes) {
        // Kiểm định từng nguyên liệu có thật trong INGREDIENT_CATALOG (bỏ nước lọc, tự khớp alias)
        const dedupIng = new Map<string, number>();
        let hasInvalidSlug = false;
        const SLUG_REPAIR: Record<string, string | null> = {
          'ing-nuoc': null,
          'ing-nuoc-loc': null,
          'ing-nuoc-soi': null,
          'ing-nuoc-dung': null,
          'ing-da-vien': null,
          'ing-dau-olive': 'ing-dau-oliu',
          'ing-oliu': 'ing-oli-u',
          'ing-gao': 'ing-gao-te',
          'ing-com': 'ing-gao-te',
          'ing-com-trang': 'ing-gao-te',
          'ing-trung': 'ing-trung-ga',
          'ing-tieu': 'ing-tieu-den',
          'ing-hanh-hoa': 'ing-hanh-la',
          'ing-hanh-kho': 'ing-hanh-tim',
          'ing-dau-phu': 'ing-dau-hu-trang',
          'ing-dau-hu': 'ing-dau-hu-trang',
          'ing-thit-bo': 'ing-thit-bo-than',
          'ing-thit-heo': 'ing-nac-vai-heo',
          'ing-nam-huong': 'ing-nam-dong-co',
        };
        for (const ing of d.ingredients) {
          if (ing.slug in SLUG_REPAIR && SLUG_REPAIR[ing.slug] === null) continue;
          const mappedSlug = SLUG_REPAIR[ing.slug] ?? ing.slug;
          const cat =
            getCatalogIngredient(mappedSlug) ??
            matchIngredientNameToCatalog(mappedSlug.replace(/^ing-/, '').replace(/-/g, ' '));
          if (!cat) {
            hasInvalidSlug = true;
            break;
          }
          dedupIng.set(cat.slug, Math.round((dedupIng.get(cat.slug) ?? 0) + ing.qty_for_2_servings));
        }
        if (hasInvalidSlug || dedupIng.size < 3) continue;

        // Hậu kiểm nghiêm ngặt nhãn chay / keto bằng code (không tin mù quáng LLM!)
        const slugs = [...dedupIng.keys()];
        const cats = slugs.map((s) => getCatalogIngredient(s)!);
        const hasAnimalFleshOrSauce = cats.some(
          (c) =>
            ['thit_heo', 'thit_bo', 'ga_vit', 'ca', 'hai_san', 'che_bien'].includes(c.category) ||
            c.slug === 'ing-nuoc-mam' ||
            c.slug === 'ing-dau-hao' ||
            c.slug === 'ing-mam-tom',
        );
        const hasEggDairyHoney = cats.some(
          (c) => c.category === 'trung' || c.category === 'sua_bo' || c.slug === 'ing-mat-ong' || c.slug === 'ing-mayonnaise',
        );
        const hasHighCarbStaple = cats.some((c) =>
          ['gao_ngu_coc', 'bun_mi_pho'].includes(c.category) &&
          !['ing-hat-chia', 'ing-hat-me', 'ing-hat-bi', 'ing-hanh-nhan', 'ing-dau-phong', 'ing-hat-dieu'].includes(c.slug),
        );

        let cleanedDietTags = [...new Set(d.diet_tags)];
        if (hasAnimalFleshOrSauce) {
          cleanedDietTags = cleanedDietTags.filter((t) => t !== 'vegan' && t !== 'vegetarian');
        } else if (hasEggDairyHoney) {
          cleanedDietTags = cleanedDietTags.filter((t) => t !== 'vegan');
          if (!cleanedDietTags.includes('vegetarian')) cleanedDietTags.push('vegetarian');
        } else {
          if (!cleanedDietTags.includes('vegan')) cleanedDietTags.push('vegan');
          if (!cleanedDietTags.includes('vegetarian')) cleanedDietTags.push('vegetarian');
        }

        if (hasHighCarbStaple || d.macros.carb_g > 22) {
          cleanedDietTags = cleanedDietTags.filter((t) => t !== 'keto');
        }
        if (hasHighCarbStaple && d.macros.carb_g > 35) {
          cleanedDietTags = cleanedDietTags.filter((t) => t !== 'low_carb');
        }
        if (d.macros.protein_g >= 28 && !cleanedDietTags.includes('high_protein')) {
          cleanedDietTags.push('high_protein');
        }
        if (cleanedDietTags.length === 0) cleanedDietTags.push('none');

        const baseSlug = `hv-${spec.id}-${toAsciiSearchKey(d.name_en || d.name_vi)
          .replace(/\s+/g, '-')
          .slice(0, 44)}`;

        validRecords.push({
          slug: baseSlug,
          name_vi: d.name_vi.trim(),
          name_en: d.name_en.trim(),
          cuisine: spec.cuisine,
          subregion: spec.subregion,
          meal_type: d.meal_type,
          diet_tags: cleanedDietTags,
          equipment: d.equipment,
          cook_time_min: d.cook_time_min,
          macros: d.macros,
          ingredients: [...dedupIng.entries()],
          steps_vi: d.steps_vi,
          steps_en: d.steps_en,
          image_url: PHOTO_URLS[d.photo_category] ?? '/assets/food/comnha.jpg',
        });
      }

      console.log(`  ✓ [${spec.id}] Harvested ${validRecords.length}/${spec.count} valid recipes (${spec.cuisine} · ${spec.subregion})`);
      return validRecords;
    } catch (err) {
      console.warn(`  ! [${spec.id}] Attempt ${attempt} error:`, (err as Error).message);
    }
  }
  return [];
}

async function main() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY in .env.local');
  const openai = new OpenAI({ apiKey });
  const catalogRef = buildCatalogPromptList();
  const outPath = join(process.cwd(), 'lib', 'ai', 'harvested-recipes.json');
  const isTopUp = process.argv.includes('--topup');

  const WAVE3_BATCHES: HarvestBatchSpec[] = [
    {
      id: 'w3-vn-bac',
      cuisine: 'viet_nam',
      subregion: 'Miền Bắc',
      count: 18,
      theme: 'Brand-new Northern Vietnamese dishes NOT YET listed: Bánh cuốn thịt bằm mộc nhĩ, Bún thang Hà Nội, Bún dọc mùng sườn mọc, Chả lá lốt/thịt băm áp chảo thơm, Thịt đông/thịt chân giò nấu măng, Vịt/Gà om nấm hương, Cá thu sốt cà chua thì là, Canh cua/tôm rau đay mướp hương, Đậu phụ tẩm hành, Lạc rang muối ăn kèm rau muống luộc dầm sấu/chanh, Miến xào cua/tôm rau cải, Xôi gà xé hành phi...',
    },
    {
      id: 'w3-vn-trung',
      cuisine: 'viet_nam',
      subregion: 'Miền Trung',
      count: 18,
      theme: 'Brand-new Central Vietnamese regional specialties: Cao lầu Hội An thịt xíu, Bún chả cá Quy Nhơn thanh ngọt, Bánh ướt/Bánh cuốn thịt nướng miền Trung, Gà nướng sả ớt lá chanh Phú Yên, Cá điêu hồng hấp cuốn bánh tráng rau sống, Mực ống nhồi thịt hấp gừng, Canh hến/tôm nấu rau muống hoặc bầu, Đậu hũ om nấm nghệ miền Trung, Cháo lươn/cháo gà hành tăm, Bò né trứng ốp la bánh mì...',
    },
    {
      id: 'w3-vn-nam',
      cuisine: 'viet_nam',
      subregion: 'Miền Nam',
      count: 18,
      theme: 'Brand-new Southern Vietnamese Mekong & Saigon dishes: Bún mắm/Bún nước lèo tôm mực cá thanh gọn, Bánh canh cua/tôm thịt nạc, Gỏi cuốn tôm thịt sốt bơ đậu phộng tương đen, Cơm chiên cá mặn/gà xé giòn, Cánh gà chiên nước mắm tỏi, Thịt ba rọi khìa nước dừa, Canh khoai mỡ/khoai lang nấu tôm bằm, Bò xào bông thiên lý/bông cải, Cháo cá điêu hồng hành gừng, Bún bì/thịt xào hành tây...',
    },
    {
      id: 'w3-kr',
      cuisine: 'a_dong',
      subregion: 'Hàn Quốc',
      count: 18,
      theme: 'Brand-new Korean home meals: Thịt heo xào cay Hàn Quốc Jeyuk-bokkeum, Canh sườn bò củ cải trắng Galbitang, Mì tương đen Jajangmyeon thịt bằm dưa leo, Bánh gạo/Cơm nắm cá ngừ Mayo Jumeokbap, Canh tương đậu Doenjang-jjigae bí ngòi đậu hũ, Bò viên nướng Hàn Quốc Tteokgalbi, Cá hồi ngâm/áp chảo tương tỏi Hàn Quốc, Salad dưa leo cay Oi-muchim kèm ức gà...',
    },
    {
      id: 'w3-jp-th',
      cuisine: 'a_dong',
      subregion: 'Thái Lan',
      count: 18,
      theme: 'Brand-new Thai dishes: Cà ri đỏ Thái Lan tôm bí đỏ cốt dừa, Gỏi đu đủ/dưa leo tôm khô đậu phộng kiểu Thái, Thịt heo nướng xiên Moo Ping ăn kèm xôi nếp, Cá điêu hồng hấp chanh ớt tỏi kiểu Thái Pla Kapong Neung Manao, Súp gà nấu cốt dừa riềng sả Tom Kha Gai, Cơm chiên ruốc/tôm cay Khao Kluk Kapi, Mì xào say rượu Pad Kee Mao bò ớt chuông...',
    },
    {
      id: 'w3-cn',
      cuisine: 'a_dong',
      subregion: 'Trung Hoa',
      count: 18,
      theme: 'Brand-new Cantonese & Chinese dishes: Mì hoành thánh/thịt viên xá xíu thanh ngọt, Đậu que xào khô thịt bằm Tứ Xuyên, Gà hấp xì dầu gừng hành kiểu Quảng Đông, Tôm xào hạt điều ớt chuông, Thịt ba chỉ kho Đông Pha mềm rục, Canh rong biển sườn non bắp ngọt, Bún/Miến xào thịt bò giá hẹ Quảng Châu, Đậu hũ non chưng trứng thịt bằm...',
    },
    {
      id: 'w3-pasta-sandwich',
      cuisine: 'au_my',
      subregion: 'Mì Ý',
      count: 18,
      theme: 'Brand-new Pasta & Mediterranean Noodle dishes: Mì Ý sốt kem trứng thịt ba chỉ áp chảo Carbonara, Mì Ý sốt húng quế hạt điều Pesto ức gà, Mì Ý sốt cà chua cay Arrabbiata tôm tươi, Nui xào cá ngừ ô liu cà chua Địa Trung Hải, Mì Ý bò viên nướng thảo mộc, Mì Ý bí ngòi nấm đùi gà sốt dầu Olive tỏi thuần chay, Nui nấu súp gà rau củ kiểu Âu Minestrone...',
    },
    {
      id: 'w3-west-pan-salad',
      cuisine: 'au_my',
      subregion: 'Sandwich',
      count: 18,
      theme: 'Brand-new Western Breakfasts, Sandwiches & Bowls: Bánh kếp chuối yến mạch trứng không bột đường, Bánh mì Pháp French Toast sữa tươi chuối, Sandwich phô mai trứng ốp la thịt nguội/ức gà Club Sandwich, Bánh cuộn Tortilla bò bằm ớt chuông kiểu Mexico Burrito, Bánh cuộn Tortilla cá hồi quả bơ, Tô sinh tố sữa chua xoài chuối hạt chia Smoothie Bowl, Trứng chần sốt sữa chua tỏi ớt kiểu Thổ Nhĩ Kỳ...',
    },
  ];

  const isWave3 = process.argv.includes('--wave3');
  const existing: HarvestedBlueprintRecord[] =
    (isTopUp || isWave3) && existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : [];

  const TOPUP_IDS = new Set([
    'asian-kr-1',
    'asian-kr-2',
    'asian-th-1',
    'asian-cn-1',
    'west-pasta-1',
    'special-keto-west',
    'special-breakfast-all',
    'vn-bac-1',
    'vn-nam-2',
  ]);
  const batchesToRun = isWave3
    ? WAVE3_BATCHES
    : isTopUp
      ? HARVEST_BATCHES.filter((b) => TOPUP_IDS.has(b.id)).map((b) => ({ ...b, id: `${b.id}-p2` }))
      : HARVEST_BATCHES;

  console.log(`[harvest-recipes] Bắt đầu thu thập ${batchesToRun.length} nhóm ẩm thực song song (existing=${existing.length})...`);
  const CONCURRENCY = 9;
  const allResults: HarvestedBlueprintRecord[] = [...existing];

  for (let i = 0; i < batchesToRun.length; i += CONCURRENCY) {
    const slice = batchesToRun.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(slice.map((b) => harvestSingleBatch(openai, b, catalogRef)));
    for (const r of batchResults) allResults.push(...r);
  }

  // Khử trùng lặp theo tên chuẩn hóa tiếng Việt và slug
  const seenNames = new Set<string>();
  const seenSlugs = new Set<string>();
  const deduped: HarvestedBlueprintRecord[] = [];
  for (const r of allResults) {
    const normName = toAsciiSearchKey(r.name_vi);
    if (seenNames.has(normName)) continue;
    seenNames.add(normName);

    let finalSlug = r.slug;
    let suffix = 2;
    while (seenSlugs.has(finalSlug)) {
      finalSlug = `${r.slug}-${suffix++}`;
    }
    seenSlugs.add(finalSlug);
    deduped.push({ ...r, slug: finalSlug });
  }

  writeFileSync(outPath, JSON.stringify(deduped, null, 2) + '\n', 'utf8');
  console.log(`[harvest-recipes] HOÀN TẤT! Đã lưu ${deduped.length} công thức chuẩn hóa vào ${outPath}`);
}

main().catch((err) => {
  console.error('[harvest-recipes] THẤT BẠI:', err);
  process.exit(1);
});
