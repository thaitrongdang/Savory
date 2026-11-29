import { normalizeName } from '@/lib/payments/prices';
import type {
  BaseUnit,
  DietaryChip,
  IngredientSuggestion,
  Locale,
  StorePriceCategory,
} from './types';
import { ingredientSlugToUuid } from './uuid';

export interface CatalogIngredient {
  id: string;                      // Deterministic UUID khớp cột ingredients.id
  slug: string;                    // Mã đọc dễ hiểu nội bộ (vd: 'ing-uc-ga')
  name_vi: string;                 // Tên chuẩn khớp trực tiếp sản phẩm Co.op & GO! trong store_prices
  name_norm: string;               // normalizeName(name_vi) - unique không dấu khớp ingredients.name_norm
  name_en: string;
  aliases_vi: string[];
  aliases_en: string[];
  category: StorePriceCategory;    // 1 trong 15 nhóm của store_prices
  base_unit: BaseUnit;
  allergen_tags: string[];
  default_pack_qty: number;
  default_pack_price_vnd: number;
  is_basic_pantry: boolean;
}

export const PRESET_ALLERGENS: DietaryChip[] = [
  { id: 'allergy-shrimp', canonical_vi: 'tôm', label: { vi: 'Tôm', en: 'Shrimp' }, icon: '🦐' },
  { id: 'allergy-crab', canonical_vi: 'cua', label: { vi: 'Cua & Ghẹ', en: 'Crab' }, icon: '🦀' },
  { id: 'allergy-fish', canonical_vi: 'cá', label: { vi: 'Cá', en: 'Fish' }, icon: '🐟' },
  { id: 'allergy-shellfish', canonical_vi: 'hải sản có vỏ', label: { vi: 'Nghêu, Sò, Mực', en: 'Shellfish & Squid' }, icon: '🦑' },
  { id: 'allergy-peanuts', canonical_vi: 'đậu phộng', label: { vi: 'Đậu phộng (Lạc)', en: 'Peanuts' }, icon: '🥜' },
  { id: 'allergy-treenuts', canonical_vi: 'hạt cây', label: { vi: 'Hạt điều, Óc chó', en: 'Tree nuts' }, icon: '🌰' },
  { id: 'allergy-dairy', canonical_vi: 'sữa', label: { vi: 'Sữa & Phô mai', en: 'Dairy & Milk' }, icon: '🥛' },
  { id: 'allergy-eggs', canonical_vi: 'trứng', label: { vi: 'Trứng', en: 'Eggs' }, icon: '🥚' },
  { id: 'allergy-soy', canonical_vi: 'đậu nành', label: { vi: 'Đậu nành', en: 'Soy' }, icon: '🫘' },
  { id: 'allergy-gluten', canonical_vi: 'gluten', label: { vi: 'Gluten (Bột mì)', en: 'Gluten (Wheat)' }, icon: '🌾' },
];

export const PRESET_DISLIKES: DietaryChip[] = [
  { id: 'dislike-scallion', canonical_vi: 'hành lá', label: { vi: 'Hành lá', en: 'Scallions' }, icon: '🌱' },
  { id: 'dislike-cilantro', canonical_vi: 'ngò rí', label: { vi: 'Ngò rí (Rau mùi)', en: 'Cilantro' }, icon: '🌿' },
  { id: 'dislike-bittermelon', canonical_vi: 'khổ qua', label: { vi: 'Khổ qua (Mướp đắng)', en: 'Bitter melon' }, icon: '🥒' },
  { id: 'dislike-spicy', canonical_vi: 'ớt', label: { vi: 'Đồ cay / Ớt', en: 'Spicy food' }, icon: '🌶️' },
  { id: 'dislike-mushroom', canonical_vi: 'nấm', label: { vi: 'Nấm', en: 'Mushrooms' }, icon: '🍄' },
  { id: 'dislike-tomato', canonical_vi: 'cà chua', label: { vi: 'Cà chua', en: 'Tomatoes' }, icon: '🍅' },
  { id: 'dislike-avocado', canonical_vi: 'quả bơ', label: { vi: 'Quả bơ', en: 'Avocado' }, icon: '🥑' },
  { id: 'dislike-shrimppaste', canonical_vi: 'mắm tôm', label: { vi: 'Mắm tôm / Mắm nêm', en: 'Shrimp paste' }, icon: '🫙' },
  { id: 'dislike-offal', canonical_vi: 'nội tạng', label: { vi: 'Nội tạng', en: 'Offal / Organ meats' }, icon: '🥩' },
  { id: 'dislike-porkfat', canonical_vi: 'mỡ heo', label: { vi: 'Mỡ heo', en: 'Pork fat' }, icon: '🥓' },
  { id: 'dislike-celery', canonical_vi: 'cần tây', label: { vi: 'Cần tây', en: 'Celery' }, icon: '🥬' },
  { id: 'dislike-durian', canonical_vi: 'sầu riêng', label: { vi: 'Sầu riêng', en: 'Durian' }, icon: '🟡' },
];

type RawIng = [
  slug: string,
  name_vi: string,
  name_en: string,
  aliases_vi: string[],
  aliases_en: string[],
  category: StorePriceCategory,
  base_unit: BaseUnit,
  allergen_tags: string[],
  default_pack_qty: number,
  default_pack_price_vnd: number,
  is_basic_pantry?: boolean,
];

// Tên tiếng Việt chính (name_vi) đã được căn chuẩn theo từ đầu của 3.621 sản phẩm thật Co.op & GO!
// trong 002_store_prices.sql để hàm matchProduct() đạt điểm khớp >= 2.5 tối đa!
const RAW_INGREDIENTS: RawIng[] = [
  // === GÀ & VỊT (ga_vit) ===
  ['ing-uc-ga', 'Ức gà', 'Chicken breast', ['ức gà phi lê', 'thịt ức gà', 'phi lê gà'], ['boneless chicken breast'], 'ga_vit', 'g', [], 500, 49000],
  ['ing-dui-ga', 'Đùi gà góc tư', 'Chicken leg quarters', ['đùi gà', 'má đùi gà', 'đùi tỏi gà'], ['chicken thighs', 'chicken drumsticks'], 'ga_vit', 'g', [], 500, 41500],
  ['ing-canh-ga', 'Cánh gà', 'Chicken wings', ['cánh gà giữa'], ['mid-joint wings'], 'ga_vit', 'g', [], 500, 49500],
  ['ing-ga-ta', 'Gà nguyên con', 'Whole cut chicken', ['thịt gà', 'gà ta'], ['chicken pieces'], 'ga_vit', 'g', [], 1000, 115000],
  ['ing-thit-vit', 'Thịt vịt', 'Duck meat', ['ức vịt', 'đùi vịt'], ['duck breast'], 'ga_vit', 'g', [], 500, 55000],

  // === THỊT HEO (thit_heo) ===
  ['ing-thit-heo-xay', 'Thịt heo xay', 'Minced pork', ['thịt lợn xay', 'thịt băm', 'thịt heo bằm', 'nạc dăm xay', 'thịt xay'], ['ground pork'], 'thit_heo', 'g', [], 300, 42000],
  ['ing-ba-chi-heo', 'Ba rọi heo', 'Pork belly', ['thịt ba chỉ heo', 'thịt ba rọi', 'ba chỉ lợn', 'ba chỉ heo'], ['streaky pork'], 'thit_heo', 'g', [], 400, 68000],
  ['ing-nac-vai-heo', 'Thịt vai heo', 'Pork shoulder', ['thịt nạc vai heo', 'nạc dăm heo', 'thịt thăn heo', 'thịt lợn nạc', 'thịt heo', 'nạc đùi heo'], ['lean pork', 'pork loin'], 'thit_heo', 'g', [], 400, 54000],
  ['ing-suon-non-heo', 'Sườn non heo', 'Pork ribs', ['sườn thăn', 'sườn lợn', 'sườn heo'], ['pork spare ribs'], 'thit_heo', 'g', [], 400, 95000],
  ['ing-chan-gio-heo', 'Chân giò heo', 'Pork hock', ['móng giò', 'giò heo rút xương'], ['pork trotter'], 'thit_heo', 'g', [], 500, 68000],
  ['ing-gan-heo', 'Tim heo', 'Pork offal / heart', ['gan heo', 'nội tạng', 'lòng heo', 'bao tử heo'], ['offal', 'organ meat', 'pork liver'], 'thit_heo', 'g', [], 300, 48000],
  ['ing-mo-heo', 'Mỡ heo', 'Pork fat', ['mỡ lợn', 'tóp mỡ'], ['lard'], 'thit_heo', 'g', [], 300, 26000],

  // === THỊT BÒ & KHÁC (thit_bo / che_bien) ===
  ['ing-thit-bo-than', 'Thịt đùi bò', 'Beef tenderloin / sirloin', ['thịt bò thăn', 'thịt bò', 'bò thái lát', 'thăn bò', 'ba chỉ bò'], ['sliced beef', 'beef tenderloin', 'sirloin beef'], 'thit_bo', 'g', [], 250, 76000],
  ['ing-bap-bo', 'Bắp bò', 'Beef shank', ['bắp bò hoa', 'gân bò', 'nạm bò'], ['beef shin'], 'thit_bo', 'g', [], 300, 88000],
  ['ing-bo-xay', 'Thịt bò xay', 'Minced beef', ['bò bằm', 'bò băm', 'bò xay'], ['ground beef'], 'thit_bo', 'g', [], 200, 55000],
  ['ing-cha-lua', 'Chả lụa', 'Vietnamese pork roll', ['giò lụa'], ['pork sausage roll'], 'che_bien', 'g', [], 250, 42000],
  ['ing-xuc-xich', 'Xúc xích', 'Sausages', ['xúc xích heo', 'xúc xích đức'], ['pork sausage'], 'che_bien', 'g', [], 250, 36000],
  ['ing-thit-xong-khoi', 'Ba rọi xông khói', 'Smoked bacon', ['thịt xông khói'], ['bacon'], 'che_bien', 'g', [], 200, 52000],
  ['ing-lap-xuong', 'Lạp xưởng', 'Chinese pork sausage', ['lạp xưởng tươi'], ['lap cheong'], 'che_bien', 'g', [], 250, 52000],
  ['ing-cha-com', 'Chả cốm', 'Green rice pork patty', ['chả cốm hà nội'], ['pork patty with young rice'], 'che_bien', 'g', [], 250, 55000],
  ['ing-bo-vien', 'Bò viên', 'Beef meatballs', ['bò viên gân'], ['beef balls'], 'che_bien', 'g', [], 250, 48000],
  ['ing-ech', 'Thịt ếch', 'Frog legs', ['đùi ếch'], ['cleaned frog'], 'ga_vit', 'g', [], 300, 52000],

  // === CÁ & HẢI SẢN (ca / hai_san) ===
  ['ing-tom-the', 'Tôm thẻ', 'Fresh whiteleg shrimp', ['tôm tươi', 'tôm sú', 'tôm bóc nõn', 'tép tươi'], ['shrimp', 'prawns'], 'hai_san', 'g', ['tôm', 'hải sản có vỏ'], 300, 68000],
  ['ing-tom-kho', 'Tôm khô', 'Dried shrimp', ['tép khô'], ['dried prawns'], 'hai_san', 'g', ['tôm', 'hải sản có vỏ'], 100, 55000],
  ['ing-cua-dong', 'Cua đồng', 'Crab meat', ['thịt cua', 'cua biển', 'ghẹ', 'riêu cua'], ['crab', 'minced field crab'], 'hai_san', 'g', ['cua', 'hải sản có vỏ'], 150, 46400],
  ['ing-ca-dieu-hong', 'Cá điêu hồng', 'Red tilapia fillet', ['cá điêu hồng phi lê', 'cá diêu hồng', 'cá rô phi'], ['tilapia', 'red tilapia fillet'], 'ca', 'g', ['cá'], 500, 52000],
  ['ing-ca-basa', 'Cá basa', 'Basa fish fillet', ['cá basa phi lê', 'cá tra', 'cá hú'], ['pangasius fillet', 'catfish fillet'], 'ca', 'g', ['cá'], 500, 42000],
  ['ing-ca-hoi', 'Cá hồi', 'Salmon fillet', ['cá hồi phi lê'], ['atlantic salmon'], 'ca', 'g', ['cá'], 200, 98000],
  ['ing-ca-thu', 'Cá thu', 'Mackerel steak', ['cá thu cắt khoanh'], ['spanish mackerel'], 'ca', 'g', ['cá'], 300, 72000],
  ['ing-ca-loc', 'Cá lóc', 'Snakehead fish', ['cá quả', 'cá chuối'], ['snakehead fillet'], 'ca', 'g', ['cá'], 500, 55000],
  ['ing-ca-nuc', 'Cá nục', 'Scad fish', ['cá bạc má'], ['round scad'], 'ca', 'g', ['cá'], 500, 42000],
  ['ing-ca-ngu-hop', 'Cá ngừ ngâm dầu', 'Canned tuna', ['cá ngừ hộp', 'cá ngừ'], ['tuna in water', 'canned tuna', 'tuna'], 'che_bien', 'g', ['cá'], 170, 34000],
  ['ing-cha-ca', 'Chả cá', 'Vietnamese fish cake', ['chả cá thác lác', 'chả cá basa'], ['fish paste'], 'che_bien', 'g', ['cá'], 250, 45000],
  ['ing-ca-com', 'Cá cơm', 'Anchovies', ['cá cơm khô'], ['dried anchovies'], 'ca', 'g', ['cá'], 200, 38000],
  ['ing-ca-chep', 'Cá chép', 'Carp steak', ['cá trắm'], ['carp fish'], 'ca', 'g', ['cá'], 500, 49000],
  ['ing-luon', 'Lươn', 'Freshwater eel', ['thịt lươn', 'lươn đồng'], ['eel fillets'], 'ca', 'g', ['cá'], 250, 75000],
  ['ing-muc-ong', 'Mực ống', 'Cleaned squid', ['mực tươi', 'mực lá'], ['squid', 'calamari'], 'hai_san', 'g', ['hải sản có vỏ'], 300, 75000],
  ['ing-bach-tuoc', 'Bạch tuộc', 'Octopus', ['bạch tuộc baby'], ['baby octopus'], 'hai_san', 'g', ['hải sản có vỏ'], 300, 68000],
  ['ing-ngheu', 'Nghêu', 'Fresh clams', ['ngao', 'hến', 'nghêu tươi'], ['clams'], 'hai_san', 'g', ['hải sản có vỏ'], 500, 29000],
  ['ing-hau-sua', 'Hàu sữa', 'Oyster meat', ['ruột hàu sữa', 'sò điệp', 'sò huyết', 'ốc'], ['oysters', 'scallops', 'mussels'], 'hai_san', 'g', ['hải sản có vỏ'], 250, 49000],

  // === TRỨNG, ĐẬU HŨ & CÁC LOẠI ĐẬU (trung / dau_hu / gao_ngu_coc) ===
  ['ing-trung-ga', 'Trứng gà', 'Chicken eggs', ['trứng gà ta', 'trứng'], ['eggs', 'egg'], 'trung', 'cái', ['trứng'], 10, 32000],
  ['ing-trung-vit', 'Trứng vịt', 'Duck eggs', ['trứng vịt muối'], ['salted duck egg'], 'trung', 'cái', ['trứng'], 10, 34000],
  ['ing-trung-cut', 'Trứng cút', 'Quail eggs', ['trứng chim cút'], ['quail egg'], 'trung', 'cái', ['trứng'], 20, 22000],
  ['ing-trung-vit-lon', 'Trứng vịt lộn', 'Balut (Fertilized duck egg)', ['hột vịt lộn'], ['balut'], 'trung', 'cái', ['trứng'], 6, 36000],
  // Đậu hũ trong Co.op & GO! bán theo hộp gram (280g - 300g) -> dùng đơn vị 'g' để khớp 100% store_prices!
  ['ing-dau-hu-trang', 'Đậu hũ trắng', 'Firm tofu', ['đậu phụ', 'đậu phụ trắng', 'tàu hũ trắng'], ['tofu', 'firm tofu blocks'], 'dau_hu', 'g', ['đậu nành'], 300, 12000],
  ['ing-dau-hu-non', 'Đậu hũ non', 'Silken tofu', ['tàu hũ non', 'đậu phụ non'], ['soft tofu'], 'dau_hu', 'g', ['đậu nành'], 300, 10000],
  ['ing-dau-hu-chien', 'Đậu hũ chiên', 'Fried tofu puffs', ['đậu phụ rán', 'tàu hũ chiên'], ['tofu puffs'], 'dau_hu', 'g', ['đậu nành'], 330, 16000],
  ['ing-tau-hu-ky', 'Tàu hũ ky', 'Tofu skin (Yuba)', ['phù trúc', 'váng đậu', 'đậu hũ ky'], ['beancurd skin'], 'dau_hu', 'g', ['đậu nành'], 200, 18000],
  ['ing-tempeh', 'Đậu nành lên men Tempeh', 'Tempeh', ['tempeh'], ['fermented soy'], 'dau_hu', 'g', ['đậu nành'], 200, 35000],
  ['ing-dau-ga', 'Đậu gà', 'Chickpeas', ['đậu gà chín'], ['garbanzo beans'], 'gao_ngu_coc', 'g', [], 400, 32000],
  ['ing-dau-lang', 'Đậu lăng', 'Lentils', ['đậu lăng đỏ', 'đậu lăng xanh'], ['red lentils'], 'gao_ngu_coc', 'g', [], 250, 34000],
  ['ing-dau-den', 'Đậu đen', 'Black beans', ['đỗ đen'], ['black turtle beans'], 'gao_ngu_coc', 'g', [], 300, 24000],
  ['ing-dau-xanh', 'Đậu xanh không vỏ', 'Split mung beans', ['đậu xanh cà vỏ', 'đỗ xanh', 'đậu xanh'], ['mung beans'], 'gao_ngu_coc', 'g', [], 300, 25000],
  ['ing-dau-do', 'Đậu đỏ', 'Red kidney / Adzuki beans', ['đỗ đỏ'], ['adzuki beans', 'red beans'], 'gao_ngu_coc', 'g', [], 300, 29000],
  ['ing-dau-ha-lan', 'Đậu Hà Lan', 'Green peas', ['đậu hà lan ngọt'], ['sweet peas'], 'rau_la', 'g', [], 400, 49500],
  ['ing-hat-sen', 'Hạt sen', 'Lotus seeds', ['hạt sen tươi', 'hạt sen khô'], ['dried lotus seeds'], 'gao_ngu_coc', 'g', [], 200, 38000],
  ['ing-edamame', 'Đậu nành lông', 'Edamame pods', ['edamame', 'đậu tương lông'], ['soybean pods'], 'gao_ngu_coc', 'g', ['đậu nành'], 400, 37200],

  // === SỮA & CHẾ PHẨM SỮA (sua_bo) ===
  ['ing-sua-tuoi', 'Sữa tươi không đường', 'Unsweetened fresh milk', ['sữa tươi'], ['milk', 'cow milk', 'whole milk'], 'sua_bo', 'ml', ['sữa'], 1000, 34000],
  ['ing-sua-dac', 'Sữa đặc', 'Condensed milk', ['sữa đặc có đường'], ['sweetened condensed milk'], 'sua_bo', 'g', ['sữa'], 380, 26000],
  ['ing-sua-chua', 'Sữa chua không đường', 'Plain yogurt', ['yaourt', 'sữa chua hy lạp', 'sữa chua'], ['greek yogurt', 'yogurt'], 'sua_bo', 'g', ['sữa'], 400, 28000],
  ['ing-pho-mai-mozzarella', 'Phô mai Mozzarella', 'Mozzarella cheese', ['phô mai bào', 'phô mai cheddar', 'phô mai'], ['cheese', 'cheddar cheese', 'parmesan', 'feta cheese'], 'sua_bo', 'g', ['sữa'], 200, 52000],
  ['ing-bo-lat', 'Bơ lạt', 'Unsalted butter', ['bơ động vật', 'bơ nhạt'], ['butter', 'dairy butter'], 'sua_bo', 'g', ['sữa'], 200, 55000],
  ['ing-kem-tuoi', 'Kem tươi Whipping Cream', 'Heavy whipping cream', ['whipping cream', 'cooking cream'], ['heavy cream', 'cooking cream'], 'sua_bo', 'ml', ['sữa'], 250, 48000],

  // === RAU LÁ, CỦ QUẢ & NẤM (rau_la / cu_qua) ===
  ['ing-bong-cai-xanh', 'Bông cải xanh', 'Broccoli', ['súp lơ xanh'], ['broccoli florets'], 'rau_la', 'g', [], 350, 26000],
  ['ing-bong-cai-trang', 'Bông cải trắng', 'Cauliflower', ['súp lơ trắng'], ['cauliflower rice'], 'rau_la', 'g', [], 400, 25000],
  ['ing-cai-ngot', 'Cải ngọt', 'Sweet bok choy', ['rau cải ngọt'], ['choy sum'], 'rau_la', 'g', [], 400, 14000],
  ['ing-cai-thia', 'Cải thìa', 'Baby bok choy', ['cải chíp'], ['pak choi', 'bok choy'], 'rau_la', 'g', [], 400, 15000],
  ['ing-cai-thao', 'Cải thảo', 'Napa cabbage', ['bắp cải thảo'], ['chinese cabbage'], 'rau_la', 'g', [], 500, 16000],
  ['ing-cai-bo-xoi', 'Cải bó xôi', 'Spinach', ['rau chân vịt', 'rau bina'], ['baby spinach'], 'rau_la', 'g', [], 300, 22000],
  ['ing-rau-muong', 'Rau muống', 'Water spinach (Morning glory)', ['rau muống nước'], ['morning glory'], 'rau_la', 'g', [], 400, 12000],
  ['ing-mong-toi', 'Mồng tơi', 'Malabar spinach', ['rau mồng tơi', 'mùng tơi'], ['ceylon spinach'], 'rau_la', 'g', [], 400, 12000],
  ['ing-rau-den', 'Rau dền', 'Amaranth greens', ['rau dền đỏ', 'rau dền cơm'], ['red amaranth'], 'rau_la', 'g', [], 400, 12000],
  ['ing-rau-ngot', 'Rau ngót', 'Katuk (Sweet leaf)', ['bồ ngót'], ['sweet leaf bush'], 'rau_la', 'g', [], 300, 14000],
  ['ing-rau-lang', 'Rau lang', 'Sweet potato greens', ['đọt lang'], ['sweet potato leaves'], 'rau_la', 'g', [], 400, 12000],
  ['ing-rau-nhut', 'Rau nhút', 'Water mimosa', ['rau rút', 'bông điên điển'], ['sesbania flowers'], 'rau_la', 'g', [], 300, 15000],
  ['ing-xa-lach', 'Xà lách', 'Romaine lettuce', ['rau xà lách', 'xà lách lô lô'], ['lettuce', 'mixed greens'], 'rau_la', 'g', [], 300, 18000],
  ['ing-bap-cai-trang', 'Bắp cải trắng', 'Green cabbage', ['bắp cải'], ['white cabbage', 'cabbage'], 'rau_la', 'g', [], 500, 15000],
  ['ing-bap-cai-tim', 'Bắp cải tím', 'Purple cabbage', ['bắp cải đỏ'], ['red cabbage'], 'rau_la', 'g', [], 400, 19000],
  ['ing-ca-chua', 'Cà chua', 'Tomatoes', ['cà chua bi'], ['tomato', 'cherry tomatoes'], 'cu_qua', 'g', [], 500, 18000],
  ['ing-dua-leo', 'Dưa leo', 'Cucumber', ['dưa chuột'], ['cucumbers'], 'cu_qua', 'g', [], 500, 15000],
  ['ing-kho-qua', 'Khổ qua', 'Bitter melon', ['mướp đắng'], ['bitter gourd'], 'cu_qua', 'g', [], 400, 16000],
  ['ing-bau', 'Bầu', 'Bottle gourd', ['bầu sao', 'quả bầu', 'trái bầu'], ['calabash'], 'cu_qua', 'g', [], 500, 14000],
  ['ing-bi-dao', 'Bí đao', 'Winter melon', ['bí xanh'], ['wax gourd'], 'cu_qua', 'g', [], 500, 14000],
  ['ing-bi-do', 'Bí đỏ', 'Pumpkin (Butternut squash)', ['bí ngô', 'bí đỏ tròn'], ['pumpkin', 'butternut squash'], 'cu_qua', 'g', [], 500, 16000],
  ['ing-muop-huong', 'Mướp hương', 'Sponge gourd (Luffa)', ['quả mướp'], ['luffa'], 'cu_qua', 'g', [], 400, 15000],
  ['ing-ca-tim', 'Cà tím', 'Eggplant (Aubergine)', ['quả cà tím'], ['eggplant', 'aubergine'], 'cu_qua', 'g', [], 400, 16000],
  ['ing-dau-que', 'Đậu que', 'Green beans', ['đậu cô ve', 'đỗ que'], ['string beans', 'french beans'], 'cu_qua', 'g', [], 300, 16000],
  ['ing-dau-bap', 'Đậu bắp', 'Okra', ['quả đậu bắp'], ['ladies fingers'], 'cu_qua', 'g', [], 300, 14000],
  ['ing-ca-rot', 'Cà rốt', 'Carrots', ['củ cà rốt'], ['carrot'], 'cu_qua', 'g', [], 500, 18000],
  ['ing-cu-cai-trang', 'Củ cải trắng', 'Daikon radish', ['củ cải'], ['white radish'], 'cu_qua', 'g', [], 500, 15000],
  ['ing-khoai-tay', 'Khoai tây Đà Lạt', 'Potatoes', ['khoai tây', 'củ khoai tây'], ['potato'], 'cu_qua', 'g', [], 500, 23000],
  ['ing-khoai-lang', 'Khoai lang mật', 'Sweet potatoes', ['khoai lang nhật', 'khoai lang'], ['sweet potato'], 'cu_qua', 'g', [], 500, 18000],
  ['ing-khoai-mon', 'Khoai môn', 'Taro root', ['khoai sọ'], ['taro'], 'cu_qua', 'g', [], 400, 24000],
  ['ing-bap-ngot', 'Bắp mỹ ngọt', 'Sweet corn', ['ngô ngọt', 'bắp ngọt'], ['corn kernels'], 'cu_qua', 'g', [], 500, 23900],
  ['ing-gia-do', 'Giá đỗ', 'Bean sprouts', ['giá sống'], ['mung bean sprouts'], 'rau_la', 'g', [], 300, 10000],
  ['ing-doc-mung', 'Dọc mùng', 'Taro stems', ['bạc hà nấu canh'], ['giant elephant ear stem'], 'rau_la', 'g', [], 200, 10000],
  ['ing-mang-tay', 'Măng tây', 'Green asparagus', ['măng tây xanh'], ['asparagus'], 'rau_la', 'g', [], 250, 38000],
  ['ing-can-tay', 'Cần tây', 'Celery', ['rau cần tây'], ['celery stalks'], 'rau_la', 'g', [], 300, 20000],
  ['ing-ot-chuong', 'Ớt chuông đỏ Đà Lạt', 'Bell peppers', ['ớt chuông', 'ớt ngọt', 'ớt chuông xanh'], ['red bell pepper', 'green bell pepper'], 'cu_qua', 'g', [], 300, 24000],
  ['ing-hanh-tay', 'Hành tây', 'Yellow onions', ['củ hành tây'], ['onion', 'red onion'], 'cu_qua', 'g', [], 500, 18000],
  ['ing-ngo-sen', 'Ngó sen', 'Lotus stems', ['ngó sen chua'], ['pickled lotus stem'], 'cu_qua', 'g', [], 300, 28000],
  ['ing-cu-sen', 'Củ sen tươi', 'Lotus root', ['củ sen'], ['sliced lotus root'], 'cu_qua', 'g', [], 250, 24900],
  ['ing-mang-tuoi', 'Măng tươi', 'Bamboo shoots', ['măng chua', 'măng khô'], ['pickled bamboo shoots'], 'cu_qua', 'g', [], 350, 20000],
  ['ing-hoa-chuoi', 'Bắp chuối bào', 'Shredded banana blossom', ['hoa chuối'], ['banana flower'], 'rau_la', 'g', [], 300, 15000],
  ['ing-cu-dau', 'Củ sắn', 'Jicama', ['củ đậu'], ['yam bean'], 'cu_qua', 'g', [], 500, 14000],
  ['ing-ca-phao', 'Cà pháo', 'Pickled Thai eggplant', ['cà pháo muối'], ['salted eggplant'], 'cu_qua', 'g', [], 250, 18000],
  ['ing-su-su', 'Su su', 'Chayote', ['quả su su', 'su hào'], ['kohlrabi'], 'cu_qua', 'g', [], 500, 14000],
  ['ing-dua-chua', 'Dưa cải chua', 'Pickled mustard greens', ['cải chua', 'dưa muối'], ['pickled greens'], 'rau_la', 'g', [], 300, 15000],
  ['ing-bi-ngoi', 'Bí ngòi xanh', 'Zucchini', ['bí ngòi'], ['courgette'], 'cu_qua', 'g', [], 500, 20000],
  ['ing-oli-u', 'Quả ô liu', 'Olives', ['ô liu đen'], ['kalamata olives', 'black olives'], 'cu_qua', 'g', [], 150, 38000],

  // === NẤM (rau_la trong store_prices) ===
  ['ing-nam-dong-co', 'Nấm hương', 'Shiitake mushrooms', ['nấm đông cô', 'nấm đông cô tươi'], ['shiitake'], 'rau_la', 'g', [], 150, 38500],
  ['ing-nam-kim-cham', 'Nấm kim châm', 'Enoki mushrooms', ['nấm kim châm trắng'], ['enoki'], 'rau_la', 'g', [], 150, 18500],
  ['ing-nam-dui-ga', 'Nấm đùi gà', 'King oyster mushrooms', ['nấm đùi gà tươi'], ['king trumpet mushroom'], 'rau_la', 'g', [], 200, 40000],
  ['ing-nam-bao-ngu', 'Nấm bào ngư xám', 'Oyster mushrooms', ['nấm bào ngư', 'nấm sò'], ['grey oyster mushroom'], 'rau_la', 'g', [], 250, 20000],
  ['ing-nam-rom', 'Nấm rơm', 'Straw mushrooms', ['nấm mỡ trắng'], ['button mushrooms', 'white mushrooms'], 'rau_la', 'g', [], 200, 32000],
  ['ing-nam-meo', 'Nấm mèo', 'Wood ear mushrooms', ['mộc nhĩ'], ['black fungus'], 'rau_la', 'g', [], 100, 18000],

  // === RAU THƠM & GIA VỊ TƯƠI (rau_la / cu_qua) ===
  ['ing-hanh-la', 'Hành lá', 'Scallions (Green onions)', ['hành hoa'], ['green onions', 'spring onions', 'scallions'], 'rau_la', 'g', [], 100, 8000],
  ['ing-ngo-ri', 'Ngò rí', 'Cilantro (Coriander)', ['rau mùi'], ['cilantro', 'coriander leaves', 'fresh coriander'], 'rau_la', 'g', [], 100, 8000],
  ['ing-ngo-gai', 'Ngò gai', 'Culantro (Sawtooth herb)', ['mùi tàu', 'rau ôm', 'ngổ'], ['culantro', 'rice paddy herb'], 'rau_la', 'g', [], 100, 8000],
  ['ing-rau-hung-que', 'Húng quế', 'Thai basil & Fresh herbs', ['rau răm', 'tía tô', 'kinh giới', 'rau thơm'], ['thai basil', 'perilla', 'vietnamese coriander', 'mint'], 'rau_la', 'g', [], 100, 9000],
  ['ing-thi-la', 'Thì là', 'Fresh dill', ['rau thì là'], ['dill'], 'rau_la', 'g', [], 100, 9000],
  ['ing-la-lot', 'Lá lốt', 'Wild betel leaves', ['lá chanh'], ['piper lolot', 'lime leaves'], 'rau_la', 'g', [], 100, 9000],
  ['ing-toi', 'Tỏi', 'Garlic', ['tỏi khô', 'tép tỏi', 'tỏi băm'], ['garlic cloves', 'minced garlic'], 'cu_qua', 'g', [], 200, 18000],
  ['ing-hanh-tim', 'Hành tím', 'Shallots', ['hành khô', 'hành hương'], ['shallot'], 'cu_qua', 'g', [], 200, 18000],
  ['ing-gung', 'Gừng', 'Fresh ginger', ['gừng tươi', 'củ gừng', 'riềng'], ['ginger', 'galangal'], 'cu_qua', 'g', [], 200, 12000],
  ['ing-sa', 'Sả cây', 'Lemongrass', ['sả băm', 'cây sả'], ['lemongrass stalks'], 'cu_qua', 'g', [], 250, 10000],
  ['ing-ot', 'Ớt hiểm', 'Fresh bird-eye chili', ['ớt sừng', 'ớt cay', 'ớt bột'], ['chili pepper', 'red chili', 'chili flakes'], 'cu_qua', 'g', [], 100, 14000],
  ['ing-nghe', 'Nghệ', 'Turmeric', ['nghệ tươi', 'bột nghệ', 'củ nghệ'], ['turmeric powder'], 'gia_vi', 'g', [], 100, 12000],
  ['ing-me-vach', 'Me vắt', 'Tamarind pulp', ['cốt me', 'me chua'], ['tamarind paste'], 'gia_vi', 'g', [], 150, 12000],
  ['ing-chanh', 'Chanh không hạt', 'Fresh seedless lime', ['chanh tươi', 'quả chanh', 'tắc', 'quất'], ['lime', 'lemon'], 'cu_qua', 'g', [], 250, 12500],

  // === GẠO, NGŨ CỐC & BÚN MÌ PHỞ (gao_ngu_coc / bun_mi_pho) ===
  ['ing-gao-te', 'Gạo Jasmine', 'Jasmine rice', ['gạo tẻ', 'gạo thơm', 'gạo', 'cơm trắng', 'cơm nguội'], ['white rice', 'steamed rice'], 'gao_ngu_coc', 'g', [], 2000, 48000, true],
  ['ing-gao-lut', 'Gạo lứt đỏ', 'Brown rice', ['gạo lứt', 'cơm gạo lứt', 'gạo lứt tím than'], ['wholegrain rice'], 'gao_ngu_coc', 'g', [], 1000, 36000],
  ['ing-gao-nep', 'Nếp cái hoa vàng', 'Glutinous sticky rice', ['gạo nếp', 'nếp sáp'], ['sticky rice'], 'gao_ngu_coc', 'g', [], 1000, 40000],
  ['ing-yen-mach', 'Yến mạch', 'Rolled oats', ['yến mạch cán dẹt'], ['oatmeal', 'oats'], 'gao_ngu_coc', 'g', [], 500, 38000],
  ['ing-hat-chia', 'Hạt chia', 'Chia seeds & Quinoa', ['diêm mạch', 'quinoa'], ['chia seeds', 'quinoa'], 'gao_ngu_coc', 'g', [], 250, 48000],
  ['ing-bun-tuoi', 'Bún tươi', 'Fresh rice vermicelli', ['bún rối'], ['fresh rice noodles'], 'bun_mi_pho', 'g', [], 500, 10600],
  ['ing-bun-gao-kho', 'Bún gạo', 'Dried rice vermicelli', ['bún khô', 'bún gạo lứt'], ['brown rice vermicelli'], 'bun_mi_pho', 'g', [], 300, 17500],
  ['ing-pho-kho', 'Bánh phở', 'Flat rice noodles (Pho)', ['bánh phở khô', 'bánh phở tươi', 'hủ tiếu tươi'], ['pho noodles', 'rice stick noodles'], 'bun_mi_pho', 'g', [], 500, 15000],
  ['ing-mi-trung', 'Mì trứng', 'Egg noodles', ['mì tươi', 'mì udon', 'mì xào'], ['ramen noodles', 'udon noodles'], 'bun_mi_pho', 'g', ['trứng', 'gluten'], 300, 18500],
  ['ing-mien-dong', 'Miến tươi', 'Glass noodles (Mung bean)', ['miến dong', 'miến đậu xanh'], ['cellophane noodles'], 'bun_mi_pho', 'g', [], 450, 25200],
  ['ing-mi-y', 'Mì Spaghetti', 'Spaghetti pasta', ['mì ý', 'nui xoắn', 'pasta'], ['spaghetti', 'penne pasta', 'fusilli'], 'bun_mi_pho', 'g', ['gluten'], 500, 35000],
  ['ing-banh-pho-cuon', 'Bánh canh', 'Thick tapioca / rice noodles', ['bánh đa cua', 'bánh canh gạo'], ['tapioca noodles'], 'bun_mi_pho', 'g', [], 500, 12200],
  ['ing-couscous', 'Hạt Couscous', 'Couscous', ['couscous'], ['mediterranean couscous'], 'gao_ngu_coc', 'g', ['gluten'], 350, 48000],
  ['ing-banh-mi', 'Bánh mì ổ', 'Vietnamese baguette', ['bánh mì'], ['baguette'], 'bun_mi_pho', 'cái', ['gluten'], 3, 15000],
  ['ing-banh-mi-nguyen-cam', 'Bánh mì sandwich nguyên cám', 'Whole-wheat sandwich bread', ['bánh mì gối', 'bánh mì đen'], ['whole grain bread', 'toast bread'], 'bun_mi_pho', 'cái', ['gluten'], 10, 28000],
  ['ing-vo-tortilla', 'Vỏ bánh cuộn Tortilla', 'Flour tortilla wraps', ['bánh tráng cuộn', 'vỏ bánh tortilla'], ['tortilla', 'wraps'], 'bun_mi_pho', 'cái', ['gluten'], 6, 36000],
  ['ing-banh-trang', 'Bánh tráng', 'Rice paper wrappers', ['bánh đa nem'], ['spring roll wrappers', 'rice paper'], 'bun_mi_pho', 'g', [], 200, 16000],
  ['ing-bot-mi', 'Bột mì số 8', 'All-purpose wheat flour', ['bột mì đa dụng', 'bột mì', 'bột chiên giòn'], ['wheat flour', 'breadcrumbs'], 'gao_ngu_coc', 'g', ['gluten'], 500, 12400],
  ['ing-bot-nang', 'Bột năng', 'Tapioca / Corn starch', ['bột bắp', 'bột sắn'], ['cornstarch', 'tapioca starch'], 'gao_ngu_coc', 'g', [], 400, 13600],

  // === TRÁI CÂY & HẠT (cu_qua / gao_ngu_coc) ===
  ['ing-dau-phong', 'Đậu phộng', 'Peanuts', ['lạc', 'đậu phụng', 'lạc rang'], ['peanut', 'roasted peanuts', 'groundnuts'], 'gao_ngu_coc', 'g', ['đậu phộng'], 300, 32200],
  ['ing-hat-dieu', 'Hạt điều', 'Cashew nuts', ['hạt điều rang'], ['cashews'], 'gao_ngu_coc', 'g', ['hạt cây'], 150, 48000],
  ['ing-hanh-nhan', 'Hạnh nhân', 'Almonds & Walnuts', ['óc chó', 'hạt dẻ', 'hạt thông'], ['almonds', 'walnuts', 'pine nuts', 'pecans'], 'gao_ngu_coc', 'g', ['hạt cây'], 150, 55000],
  ['ing-hat-me', 'Mè trắng', 'Sesame seeds', ['hạt mè', 'vừng', 'mè đen'], ['sesame'], 'gao_ngu_coc', 'g', ['mè'], 200, 31800],
  ['ing-hat-bi', 'Hạt bí xanh', 'Pumpkin & Sunflower seeds', ['hạt hướng dương'], ['pumpkin seeds', 'sunflower seeds'], 'gao_ngu_coc', 'g', [], 150, 35000],
  ['ing-qua-bo', 'Quả bơ', 'Avocado', ['trái bơ', 'bơ sáp'], ['ripe avocado'], 'cu_qua', 'g', [], 400, 32000],
  ['ing-chuoi', 'Chuối chín', 'Bananas', ['chuối già', 'chuối sứ'], ['banana'], 'cu_qua', 'g', [], 600, 18000],
  ['ing-tao', 'Táo tươi', 'Apples', ['quả táo'], ['apple'], 'cu_qua', 'g', [], 500, 35000],
  ['ing-thom-dua', 'Thơm', 'Pineapple', ['dứa', 'khóm', 'trái thơm'], ['fresh pineapple'], 'cu_qua', 'g', [], 500, 18000],
  ['ing-xoai', 'Xoài', 'Mango', ['xoài cát', 'xoài keo'], ['green mango', 'ripe mango'], 'cu_qua', 'g', [], 500, 24000],
  ['ing-cam', 'Cam sành', 'Oranges', ['quả cam', 'quýt'], ['orange'], 'cu_qua', 'g', [], 500, 22000],
  ['ing-buoi', 'Bưởi da xanh', 'Pomelo', ['múi bưởi'], ['grapefruit'], 'cu_qua', 'g', [], 500, 32000],
  ['ing-dua-gang', 'Thanh long', 'Dragon fruit & Melon', ['dưa lưới'], ['cantaloupe', 'dragon fruit'], 'cu_qua', 'g', [], 500, 25000],
  ['ing-dau-tay', 'Dâu tây', 'Strawberries & Berries', ['việt quất'], ['strawberries', 'blueberries', 'berries'], 'cu_qua', 'g', [], 250, 55000],
  ['ing-trai-cay-kho', 'Nho khô', 'Raisins & Dried cranberries', ['nam việt quất'], ['raisins', 'cranberries'], 'gao_ngu_coc', 'g', [], 150, 34000],
  ['ing-sau-rieng', 'Sầu riêng', 'Durian', ['cơm sầu riêng'], ['durian flesh'], 'cu_qua', 'g', [], 300, 75000],
  ['ing-rong-bien', 'Rong biển khô', 'Dried seaweed (Nori / Wakame)', ['lá kim', 'rong biển nấu canh'], ['nori', 'wakame', 'seaweed'], 'gia_vi', 'g', [], 50, 26000],

  // === DẦU ĂN & GIA VỊ (dau_an / gia_vi) ===
  ['ing-muoi', 'Muối biển', 'Sea salt', ['muối ăn', 'muối i-ốt', 'muối'], ['salt', 'table salt'], 'gia_vi', 'g', [], 500, 3600, true],
  ['ing-duong', 'Đường tinh luyện', 'Sugar', ['đường cát', 'đường trắng', 'đường'], ['white sugar', 'brown sugar'], 'gia_vi', 'g', [], 500, 16000, true],
  ['ing-tieu-den', 'Tiêu đen', 'Black pepper', ['hạt tiêu', 'tiêu xay'], ['ground black pepper'], 'gia_vi', 'g', [], 50, 18000, true],
  ['ing-hat-nem', 'Hạt nêm', 'Seasoning powder', ['hạt nêm nấm', 'bột ngọt'], ['mushroom seasoning', 'bouillon'], 'gia_vi', 'g', [], 400, 32000, true],
  ['ing-nuoc-mam', 'Nước mắm', 'Fish sauce', ['nước mắm truyền thống'], ['vietnamese fish sauce'], 'gia_vi', 'ml', ['cá'], 500, 31000, true],
  ['ing-nuoc-tuong', 'Nước tương', 'Soy sauce', ['xì dầu'], ['light soy sauce', 'tamari'], 'gia_vi', 'ml', ['đậu nành', 'gluten'], 500, 18600, true],
  ['ing-dau-an', 'Dầu ăn', 'Vegetable cooking oil', ['dầu thực vật', 'dầu đậu nành', 'dầu hướng dương'], ['cooking oil', 'canola oil'], 'dau_an', 'ml', [], 400, 21900, true],
  ['ing-dau-oliu', 'Dầu Olive', 'Extra virgin olive oil', ['dầu ô liu', 'dầu oliu'], ['olive oil', 'extra virgin olive oil'], 'dau_an', 'ml', [], 250, 75500],
  ['ing-dau-me', 'Dầu mè thơm', 'Sesame oil', ['dầu vừng', 'dầu mè'], ['toasted sesame oil'], 'dau_an', 'ml', ['mè'], 100, 24200],
  ['ing-dau-hao', 'Dầu hào', 'Oyster sauce', ['dầu hào chay'], ['vegetarian oyster sauce'], 'gia_vi', 'g', ['hải sản có vỏ', 'đậu nành'], 350, 26000],
  ['ing-giam-gao', 'Giấm gạo', 'Rice vinegar / Apple cider vinegar', ['giấm ăn', 'giấm táo'], ['vinegar', 'balsamic vinegar'], 'gia_vi', 'ml', [], 400, 18000],
  ['ing-mat-ong', 'Mật ong', 'Pure honey', ['mật ong rừng'], ['honey'], 'gia_vi', 'ml', [], 250, 52000],
  ['ing-nuoc-cot-dua', 'Nước cốt dừa', 'Coconut milk', ['cốt dừa'], ['canned coconut milk', 'coconut cream'], 'gia_vi', 'ml', [], 400, 26000],
  ['ing-tuong-ot', 'Tương ớt', 'Chili sauce / Ketchup', ['tương cà'], ['sriracha', 'ketchup'], 'gia_vi', 'g', [], 250, 16000],
  ['ing-sot-me-rang', 'Xốt mè rang', 'Roasted sesame dressing', ['sốt mè rang'], ['sesame salad dressing'], 'gia_vi', 'ml', ['mè', 'trứng', 'đậu nành'], 210, 42000],
  ['ing-mayonnaise', 'Xốt Mayonnaise', 'Mayonnaise', ['sốt mayonnaise', 'mayo'], ['japanese mayo'], 'gia_vi', 'g', ['trứng'], 130, 28000],
  ['ing-tuong-han-quoc', 'Tương ớt Hàn Quốc', 'Gochujang / Miso paste', ['tương miso', 'gochujang'], ['miso paste', 'korean chili paste'], 'gia_vi', 'g', ['đậu nành', 'gluten'], 200, 42000],
  ['ing-kim-chi', 'Kim chi cải thảo', 'Napa cabbage kimchi', ['kim chi'], ['korean kimchi'], 'che_bien', 'g', [], 300, 32000],
  ['ing-sot-ca-chua-y', 'Sốt cà chua', 'Marinara pasta sauce', ['sốt mì ý', 'cà chua hộp'], ['tomato pasta sauce', 'crushed tomatoes'], 'gia_vi', 'g', [], 350, 38000],
  ['ing-mam-tom', 'Mắm tôm', 'Fermented shrimp paste', ['mắm nêm', 'mắm ruốc'], ['shrimp paste', 'anchovy sauce'], 'gia_vi', 'g', ['tôm', 'cá', 'hải sản có vỏ'], 200, 24000],
  ['ing-sa-te', 'Sa tế', 'Chili satay oil', ['sa tế tôm', 'sa tế chay'], ['satay chili oil'], 'gia_vi', 'g', [], 100, 18000],
  ['ing-bot-ca-ri', 'Bột cà ri', 'Curry powder & Five-spice', ['ngũ vị hương', 'lá oregano'], ['curry powder', 'five spice', 'dried oregano'], 'gia_vi', 'g', [], 50, 12000],
  ['ing-nuoc-mau', 'Nước màu dừa', 'Caramel cooking sauce', ['nước hàng'], ['coconut caramel'], 'gia_vi', 'ml', [], 150, 18000],
  ['ing-chao', 'Chao', 'Fermented bean curd', ['chao môn'], ['fermented tofu'], 'gia_vi', 'g', ['đậu nành'], 180, 20000],
  ['ing-bo-dau-phong', 'Bơ đậu phộng', 'Creamy peanut butter', ['bơ lạc'], ['peanut butter'], 'gia_vi', 'g', ['đậu phộng'], 250, 45000],
  ['ing-tahini', 'Sốt mè Tahini', 'Tahini paste', ['tahini'], ['sesame paste'], 'gia_vi', 'g', ['mè'], 200, 58000],
];

export const INGREDIENT_CATALOG: CatalogIngredient[] = RAW_INGREDIENTS.map(
  ([
    slug,
    name_vi,
    name_en,
    aliases_vi,
    aliases_en,
    category,
    base_unit,
    allergen_tags,
    default_pack_qty,
    default_pack_price_vnd,
    is_basic_pantry,
  ]) => ({
    id: ingredientSlugToUuid(slug),
    slug,
    name_vi,
    name_norm: normalizeName(name_vi),
    name_en,
    aliases_vi,
    aliases_en,
    category,
    base_unit,
    allergen_tags,
    default_pack_qty,
    default_pack_price_vnd,
    is_basic_pantry: Boolean(is_basic_pantry),
  }),
);

const INGREDIENT_BY_KEY = new Map<string, CatalogIngredient>();
for (const item of INGREDIENT_CATALOG) {
  INGREDIENT_BY_KEY.set(item.id, item);
  INGREDIENT_BY_KEY.set(item.slug, item);
  INGREDIENT_BY_KEY.set(item.name_norm, item);
}

interface IndexedCatalogEntry {
  item: CatalogIngredient;
  allKeys: { full: string; tokens: string[]; isPrimary: boolean }[];
}

const VI_COLLATOR = new Intl.Collator('vi');

const INDEXED_CATALOG: IndexedCatalogEntry[] = INGREDIENT_CATALOG.map((item) => {
  const rawList = [
    { text: item.name_vi, isPrimary: true },
    { text: item.name_en, isPrimary: true },
    ...item.aliases_vi.map((text) => ({ text, isPrimary: false })),
    ...item.aliases_en.map((text) => ({ text, isPrimary: false })),
  ];
  const allKeys = rawList
    .map(({ text, isPrimary }) => {
      const full = normalizeName(text);
      return { full, tokens: full ? full.split(' ') : [], isPrimary };
    })
    .filter((k) => k.full.length > 0);

  return { item, allKeys };
});

export function getCatalogIngredient(idOrSlug: string): CatalogIngredient | undefined {
  return INGREDIENT_BY_KEY.get(idOrSlug);
}

/**
 * Tìm kiếm nguyên liệu tức thì (< 1ms) cho Search Bar Dị ứng / Món không thích / Tủ lạnh số.
 * Hỗ trợ gõ Tiếng Việt có dấu, Tiếng Việt không dấu, phương ngữ vùng miền và Tiếng Anh.
 */
export function searchIngredients(
  query: string,
  locale: Locale = 'vi',
  limit = 10,
): IngredientSuggestion[] {
  const q = normalizeName(query);
  if (!q) {
    return INGREDIENT_CATALOG.slice(0, limit).map((item) => ({
      id: item.id,
      slug: item.slug,
      name: locale === 'en' ? item.name_en : item.name_vi,
      name_vi: item.name_vi,
      name_en: item.name_en,
      category: item.category,
      base_unit: item.base_unit,
    }));
  }

  const scored: { item: CatalogIngredient; score: number }[] = [];

  for (const entry of INDEXED_CATALOG) {
    let bestScore = 0;
    for (const key of entry.allKeys) {
      if (key.full === q) {
        bestScore = Math.max(bestScore, key.isPrimary ? 100 : 95);
      } else if (key.full.startsWith(q)) {
        bestScore = Math.max(bestScore, key.isPrimary ? 85 : 80);
      } else if (key.tokens.some((token) => token.startsWith(q))) {
        bestScore = Math.max(bestScore, key.isPrimary ? 75 : 70);
      } else if (key.full.includes(q)) {
        bestScore = Math.max(bestScore, 55);
      }
    }
    if (bestScore > 0) {
      scored.push({ item: entry.item, score: bestScore });
    }
  }

  scored.sort((a, b) => b.score - a.score || VI_COLLATOR.compare(a.item.name_vi, b.item.name_vi));

  return scored.slice(0, limit).map(({ item }) => ({
    id: item.id,
    slug: item.slug,
    name: locale === 'en' ? item.name_en : item.name_vi,
    name_vi: item.name_vi,
    name_en: item.name_en,
    category: item.category,
    base_unit: item.base_unit,
  }));
}
