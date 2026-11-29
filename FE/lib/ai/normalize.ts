import { normalizeName } from '@/lib/payments/prices';
import { INGREDIENT_CATALOG } from './dietary-catalog';

/**
 * Chuẩn hóa chuỗi tiếng Việt về chữ thường Unicode NFC (GIỮ NGUYÊN DẤU)
 * để không bao giờ nhầm "bò" với "bơ", "cá" với "cà", "tôm" với "thơm".
 */
export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Chuyển chuỗi sang khóa ASCII không dấu (dùng cùng chuẩn `normalizeName` của Dũng).
 */
export function toAsciiSearchKey(input: string): string {
  return normalizeName(input);
}

const EXCLUSION_GROUPS: Record<string, { terms: string[]; safeCompounds?: string[] }> = {
  peanuts: {
    terms: ['đậu phộng', 'lạc', 'đậu phụng', 'bơ đậu phộng', 'peanut', 'peanuts', 'peanut butter', 'groundnut', 'groundnuts'],
  },
  tree_nuts: {
    terms: ['hạt cây', 'hạt điều', 'óc chó', 'hạnh nhân', 'hạt dẻ', 'hạt thông', 'mắc ca', 'hạt hồ trăn', 'tree nut', 'tree nuts', 'cashew', 'cashews', 'walnut', 'walnuts', 'almond', 'almonds', 'pecan', 'pecans', 'pistachio', 'macadamia', 'pine nut', 'pine nuts', 'hazelnut'],
    safeCompounds: ['nước cốt dừa', 'cốt dừa', 'dừa', 'coconut', 'coconut milk', 'coconut cream', 'butternut', 'nutmeg', 'nhục đậu khấu', 'water chestnut', 'củ năng'],
  },
  shrimp: {
    terms: ['tôm', 'tép', 'mắm tôm', 'mắm ruốc', 'sa tế tôm', 'shrimp', 'shrimps', 'prawn', 'prawns'],
  },
  crab: {
    terms: ['cua', 'ghẹ', 'riêu cua', 'crab', 'crabs'],
    safeCompounds: ['nấm đùi gà', 'cà chua'],
  },
  fish: {
    terms: ['cá', 'cá hồi', 'cá basa', 'cá điêu hồng', 'cá diêu hồng', 'cá thu', 'cá lóc', 'cá quả', 'cá nục', 'cá ngừ', 'cá chép', 'cá cơm', 'lươn', 'chả cá', 'nước mắm', 'mắm nêm', 'mắm cá', 'fish', 'salmon', 'tilapia', 'tuna', 'mackerel', 'catfish', 'anchovy', 'fish sauce'],
  },
  shellfish: {
    terms: [
      'hải sản có vỏ', 'tôm', 'tép', 'cua', 'ghẹ', 'mực', 'bạch tuộc', 'nghêu', 'ngao', 'hến', 'sò', 'sò điệp', 'hàu', 'ốc', 'dầu hào', 'mắm tôm',
      'shellfish', 'shrimp', 'prawn', 'prawns', 'crab', 'squid', 'calamari', 'octopus', 'clam', 'clams', 'mussel', 'mussels', 'oyster', 'oysters', 'scallop', 'scallops',
    ],
    safeCompounds: ['nấm bào ngư', 'nấm bào ngư xám', 'nấm sò', 'oyster mushroom', 'oyster mushrooms', 'king oyster mushroom', 'dầu hào chay', 'vegetarian oyster sauce'],
  },
  seafood: {
    terms: [
      'hải sản', 'hải sản có vỏ', 'tôm', 'tép', 'cua', 'ghẹ', 'cá', 'mực', 'bạch tuộc', 'nghêu', 'ngao', 'hến', 'sò', 'hàu', 'ốc', 'chả cá', 'mắm tôm', 'nước mắm', 'dầu hào',
      'seafood', 'shellfish', 'fish', 'shrimp', 'prawn', 'crab', 'salmon', 'tilapia', 'tuna', 'squid', 'clam', 'clams', 'oyster', 'oysters',
    ],
    safeCompounds: ['nấm bào ngư', 'nấm bào ngư xám', 'nấm sò', 'oyster mushroom', 'oyster mushrooms', 'king oyster mushroom'],
  },
  dairy: {
    terms: [
      'sữa', 'sữa tươi', 'sữa đặc', 'sữa chua', 'yaourt', 'phô mai', 'bơ lạt', 'bơ động vật', 'kem tươi', 'whipping cream', 'cooking cream',
      'dairy', 'milk', 'cheese', 'mozzarella', 'cheddar', 'parmesan', 'feta', 'butter', 'yogurt', 'heavy cream', 'condensed milk',
    ],
    safeCompounds: [
      'nước cốt dừa', 'cốt dừa', 'coconut milk', 'coconut cream',
      'sữa đậu nành', 'soy milk', 'sữa hạnh nhân', 'almond milk', 'sữa yến mạch', 'oat milk', 'sữa hạt',
      'bơ đậu phộng', 'peanut butter', 'quả bơ', 'trái bơ', 'bơ sáp', 'butternut', 'hàu sữa', 'cải chíp sữa', 'khoai lang sữa',
    ],
  },
  eggs: {
    terms: ['trứng', 'trứng gà', 'trứng vịt', 'trứng cút', 'trứng vịt lộn', 'hột vịt', 'mayonnaise', 'xốt mayonnaise', 'mì trứng', 'egg', 'eggs', 'quail egg', 'duck egg', 'mayo'],
    safeCompounds: ['eggplant', 'eggplants', 'cà tím'],
  },
  soy: {
    terms: ['đậu nành', 'đậu hũ', 'đậu phụ', 'tàu hũ', 'tàu hũ ky', 'phù trúc', 'váng đậu', 'tempeh', 'edamame', 'nước tương', 'xì dầu', 'tương miso', 'chao', 'soy', 'soya', 'tofu', 'soy sauce', 'miso'],
  },
  gluten: {
    terms: ['gluten', 'bột mì', 'bột mì số 8', 'lúa mì', 'bánh mì', 'mì ý', 'mì spaghetti', 'spaghetti', 'pasta', 'nui', 'mì trứng', 'mì udon', 'vỏ bánh tortilla', 'tortilla', 'couscous', 'nước tương', 'wheat', 'bread', 'baguette', 'flour'],
    safeCompounds: ['bột năng', 'bột bắp', 'bột gạo', 'bún gạo', 'bánh phở', 'phở', 'miến', 'tamari', 'bánh tráng', 'bánh canh'],
  },
  sesame: {
    terms: ['mè', 'mè trắng', 'mè đen', 'vừng', 'hạt mè', 'dầu mè', 'dầu mè thơm', 'dầu vừng', 'sốt mè rang', 'xốt mè rang', 'tahini', 'sesame', 'sesame oil', 'sesame seeds'],
    safeCompounds: ['me vắt', 'cốt me', 'canh chua me'],
  },
  bitter_melon: {
    terms: ['khổ qua', 'mướp đắng', 'bitter melon', 'bitter gourd'],
  },
  cilantro: {
    terms: ['ngò rí', 'rau mùi', 'ngò', 'cilantro', 'coriander', 'coriander leaves', 'fresh coriander'],
    safeCompounds: ['ngó sen', 'bí ngô', 'bắp ngô', 'ngô ngọt'],
  },
  scallion: {
    terms: ['hành lá', 'hành hoa', 'scallion', 'scallions', 'green onion', 'green onions', 'spring onion', 'spring onions'],
    safeCompounds: ['hành nhân', 'hạnh nhân'],
  },
  avocado: {
    terms: ['quả bơ', 'trái bơ', 'bơ sáp', 'avocado', 'avocados'],
    safeCompounds: ['bơ lạt', 'bơ động vật', 'bơ nhạt', 'bơ đậu phộng', 'thịt bò', 'bắp bò', 'thịt đùi bò'],
  },
  pineapple: {
    terms: ['thơm', 'dứa', 'khóm', 'trái thơm', 'pineapple'],
    safeCompounds: ['gạo thơm', 'gạo jasmine', 'dầu mè thơm', 'rau thơm', 'hành thơm', 'nấm hương thơm'],
  },
  pork: {
    terms: ['thịt heo', 'thịt lợn', 'ba chỉ heo', 'ba rọi heo', 'ba rọi', 'thịt vai heo', 'nạc vai heo', 'sườn heo', 'sườn non heo', 'heo xay', 'lợn xay', 'mỡ heo', 'gan heo', 'tim heo', 'chân giò heo', 'chả lụa', 'lạp xưởng', 'pork', 'bacon', 'lard'],
  },
  beef: {
    terms: ['thịt bò', 'thịt đùi bò', 'bò thăn', 'bắp bò', 'bò xay', 'bò bằm', 'bò viên', 'gân bò', 'beef', 'steak', 'sirloin'],
    safeCompounds: ['quả bơ', 'trái bơ', 'bơ lạt', 'bơ đậu phộng'],
  },
  chicken: {
    terms: ['gà', 'thịt gà', 'ức gà', 'đùi gà', 'đùi gà góc tư', 'cánh gà', 'chân gà', 'gà xé', 'gà ta', 'chicken', 'chicken breast', 'chicken thigh', 'chicken thighs', 'chicken wing'],
    safeCompounds: ['nấm đùi gà', 'đậu gà', 'trứng gà', 'hạt nêm gà', 'king oyster mushroom', 'king oyster mushrooms', 'chickpea', 'chickpeas'],
  },
  duck: {
    terms: ['vịt', 'thịt vịt', 'ức vịt', 'vịt quay', 'duck', 'duck breast'],
    safeCompounds: ['trứng vịt', 'hột vịt', 'trứng vịt lộn'],
  },
  red_meat: {
    terms: [
      'thịt đỏ', 'red meat', 'thịt bò', 'thịt đùi bò', 'bò thăn', 'bắp bò', 'bò xay', 'bò bằm', 'bò viên', 'gân bò', 'beef', 'steak', 'sirloin',
      'thịt heo', 'thịt lợn', 'ba chỉ heo', 'ba rọi heo', 'ba rọi', 'thịt vai heo', 'nạc vai heo', 'sườn heo', 'sườn non heo', 'heo xay', 'lợn xay', 'chả lụa', 'lạp xưởng', 'pork', 'bacon', 'thịt cừu', 'thịt dê', 'lamb',
    ],
    safeCompounds: ['quả bơ', 'trái bơ', 'bơ lạt', 'bơ đậu phộng'],
  },
  spicy: {
    terms: ['ớt', 'ớt cay', 'đồ cay', 'vị cay', 'ớt hiểm', 'ớt bột', 'sa tế', 'tương ớt', 'gochujang', 'spicy', 'spicy food', 'chili', 'chilli', 'sriracha'],
    safeCompounds: ['ớt chuông', 'ớt chuông đỏ đà lạt', 'ớt ngọt', 'bell pepper', 'bell peppers'],
  },
  shrimp_paste: {
    terms: ['mắm tôm', 'mắm nêm', 'mắm ruốc', 'shrimp paste', 'fermented shrimp paste'],
  },
  fermented: {
    terms: ['đồ lên men', 'lên men', 'muối chua', 'kim chi', 'kimchi', 'dưa cải chua', 'dưa chua', 'cải chua', 'mắm tôm', 'mắm nêm', 'mắm ruốc', 'chao', 'tương miso', 'miso', 'tempeh', 'fermented', 'fermented food', 'pickled'],
  },
  fried_oily: {
    terms: ['đồ chiên', 'đồ rán', 'chiên giòn', 'chiên xù', 'rán giòn', 'ngập dầu', 'nhiều dầu mỡ', 'đồ dầu mỡ', 'mỡ heo', 'tóp mỡ', 'deep fried', 'greasy'],
    safeCompounds: ['nồi chiên không dầu', 'air fryer', 'air-fryer'],
  },
  onion: {
    terms: ['hành tây', 'onion', 'onions', 'yellow onion', 'red onion'],
  },
  all_onions: {
    terms: ['hành', 'các loại hành', 'hành lá', 'hành hoa', 'hành tây', 'hành tím', 'hành khô', 'hành phi', 'hẹ', 'onion', 'onions', 'scallion', 'scallions', 'shallot', 'shallots', 'chives'],
    safeCompounds: ['hạnh nhân', 'hành nhân'],
  },
  garlic: {
    terms: ['tỏi', 'tỏi băm', 'tỏi phi', 'garlic'],
  },
  onion_garlic: {
    terms: ['hành tỏi', 'ngũ vị tân', 'hành lá', 'hành hoa', 'hành tây', 'hành tím', 'hành khô', 'tỏi', 'tỏi băm', 'hẹ', 'onion', 'onions', 'garlic', 'scallion', 'shallot'],
    safeCompounds: ['hạnh nhân', 'hành nhân'],
  },
  coconut: {
    terms: ['dừa', 'nước cốt dừa', 'cốt dừa', 'nước dừa', 'cơm dừa', 'dừa nạo', 'coconut', 'coconut milk', 'coconut cream', 'coconut water'],
    safeCompounds: ['dưa leo', 'dưa chuột', 'dưa cải', 'dưa chua', 'dưa hấu', 'dứa'],
  },
  celery: {
    terms: ['cần tây', 'rau cần', 'celery'],
  },
  mushroom: {
    terms: ['nấm', 'nấm đông cô', 'nấm hương', 'nấm kim châm', 'nấm đùi gà', 'nấm bào ngư', 'nấm bào ngư xám', 'nấm sò', 'nấm rơm', 'nấm mèo', 'mộc nhĩ', 'mushroom', 'mushrooms', 'shiitake', 'enoki'],
    safeCompounds: ['hạt nêm'],
  },
  offal: {
    terms: ['nội tạng', 'lòng', 'gan heo', 'lòng heo', 'tim heo', 'cật', 'phèo', 'bao tử heo', 'mề gà', 'lòng gà', 'tiết', 'offal', 'organ meat', 'organ meats', 'liver'],
    safeCompounds: ['lòng đào', 'lòng đỏ', 'lòng trắng'],
  },
  pork_fat: {
    terms: ['mỡ heo', 'mỡ lợn', 'tóp mỡ', 'pork fat', 'lard'],
  },
};

const TRIGGER_TO_GROUP = new Map<string, string>();
const ASCII_FALLBACK_TO_GROUP = new Map<string, string>();

for (const [groupKey, def] of Object.entries(EXCLUSION_GROUPS)) {
  for (const term of def.terms) {
    TRIGGER_TO_GROUP.set(normalizeVietnameseText(term), groupKey);
  }
}

const UNAMBIGUOUS_ASCII_ALIASES: Record<string, string> = {
  'dau phong': 'peanuts',
  'lac': 'peanuts',
  'peanut': 'peanuts',
  'peanuts': 'peanuts',
  'hat cay': 'tree_nuts',
  'hat dieu': 'tree_nuts',
  'oc cho': 'tree_nuts',
  'hanh nhan': 'tree_nuts',
  'tree nut': 'tree_nuts',
  'tree nuts': 'tree_nuts',
  'tom': 'shrimp',
  'shrimp': 'shrimp',
  'cua': 'crab',
  'ghe': 'crab',
  'crab': 'crab',
  'fish': 'fish',
  'hai san co vo': 'shellfish',
  'shellfish': 'shellfish',
  'hai san': 'seafood',
  'seafood': 'seafood',
  'sua': 'dairy',
  'pho mai': 'dairy',
  'dairy': 'dairy',
  'milk': 'dairy',
  'cheese': 'dairy',
  'trung': 'eggs',
  'egg': 'eggs',
  'eggs': 'eggs',
  'dau nanh': 'soy',
  'dau hu': 'soy',
  'dau phu': 'soy',
  'soy': 'soy',
  'tofu': 'soy',
  'gluten': 'gluten',
  'bot mi': 'gluten',
  'wheat': 'gluten',
  'hat me': 'sesame',
  'me trang': 'sesame',
  'vung': 'sesame',
  'sesame': 'sesame',
  'kho qua': 'bitter_melon',
  'muop dang': 'bitter_melon',
  'bitter melon': 'bitter_melon',
  'ngo ri': 'cilantro',
  'rau mui': 'cilantro',
  'cilantro': 'cilantro',
  'coriander': 'cilantro',
  'hanh la': 'scallion',
  'scallion': 'scallion',
  'scallions': 'scallion',
  'qua bo': 'avocado',
  'trai bo': 'avocado',
  'avocado': 'avocado',
  'dua': 'pineapple',
  'khom': 'pineapple',
  'pineapple': 'pineapple',
  'mam tom': 'shrimp_paste',
  'mam nem': 'shrimp_paste',
  'shrimp paste': 'shrimp_paste',
  'do cay': 'spicy',
  'spicy': 'spicy',
  'spicy food': 'spicy',
  'noi tang': 'offal',
  'offal': 'offal',
  'mo heo': 'pork_fat',
  'mo lon': 'pork_fat',
  'pork fat': 'pork_fat',
  'thit ga': 'chicken',
  'uc ga': 'chicken',
  'dui ga': 'chicken',
  'canh ga': 'chicken',
  'chicken': 'chicken',
  'thit vit': 'duck',
  'vit': 'duck',
  'duck': 'duck',
  'thit bo': 'beef',
  'beef': 'beef',
  'thit heo': 'pork',
  'thit lon': 'pork',
  'pork': 'pork',
  'thit do': 'red_meat',
  'red meat': 'red_meat',
  'do tanh': 'seafood',
  'mui tanh': 'seafood',
  'ca tanh': 'fish',
  'do len men': 'fermented',
  'mon len men': 'fermented',
  'fermented': 'fermented',
  'kim chi': 'fermented',
  'kimchi': 'fermented',
  'do chien': 'fried_oily',
  'do chien ran': 'fried_oily',
  'nhieu dau mo': 'fried_oily',
  'do dau mo': 'fried_oily',
  'hanh tay': 'onion',
  'onion': 'onion',
  'onions': 'onion',
  'cac loai hanh': 'all_onions',
  'hanh toi': 'onion_garlic',
  'toi': 'garlic',
  'garlic': 'garlic',
  'nuoc cot dua': 'coconut',
  'cot dua': 'coconut',
  'coconut': 'coconut',
  'can tay': 'celery',
  'celery': 'celery',
  'nam': 'mushroom',
  'mushroom': 'mushroom',
  'mushrooms': 'mushroom',
};

// Trigger bổ sung cho các cụm mô tả tự nhiên tiếng Việt có dấu
TRIGGER_TO_GROUP.set('đồ tanh', 'seafood');
TRIGGER_TO_GROUP.set('mùi tanh', 'seafood');
TRIGGER_TO_GROUP.set('cá tanh', 'fish');

for (const [ascii, group] of Object.entries(UNAMBIGUOUS_ASCII_ALIASES)) {
  ASCII_FALLBACK_TO_GROUP.set(ascii, group);
}

const AMBIGUOUS_ASCII_KEYS = new Set(['bo', 'ca', 'me', 'thom', 'dua', 'ga', 'go', 'la', 'sa']);

const CATALOG_TERM_EXPANSION = new Map<string, string[]>();
const CATALOG_ASCII_EXPANSION = new Map<string, string[]>();

for (const item of INGREDIENT_CATALOG) {
  const family = Array.from(
    new Set(
      [item.name_vi, item.name_en, ...item.aliases_vi, ...item.aliases_en].map(
        normalizeVietnameseText,
      ),
    ),
  );
  for (const term of family) {
    CATALOG_TERM_EXPANSION.set(term, family);
    const ascii = toAsciiSearchKey(term);
    if (ascii.length >= 3 && !AMBIGUOUS_ASCII_KEYS.has(ascii) && !CATALOG_ASCII_EXPANSION.has(ascii)) {
      CATALOG_ASCII_EXPANSION.set(ascii, family);
    }
  }
}

/** Bộ nhớ đệm các luật mở rộng ngữ nghĩa do AI (`dietary-compiler.ts`) biên dịch từ chuỗi tự nhập mới. */
const COMPILED_CUSTOM_RULES = new Map<string, { terms: string[]; safeCompounds: string[] }>();

export function stripNaturalDietaryPrefix(raw: string): string {
  return normalizeVietnameseText(raw)
    .replace(
      /^(tôi\s+|mình\s+|em\s+|nhà mình\s+)?(bị\s+)?(dị ứng với|dị ứng|không ăn được|ko ăn được|không ăn|ko ăn|k ăn|không thích ăn|không thích|ko thích|ghét ăn|ghét|kiêng ăn|kiêng|tránh ăn|tránh|sợ mùi|sợ|hạn chế|allergic to|intolerant to|avoid|no|dislike|hate|don't eat|do not eat)\s+/i,
      '',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function registerCompiledDietaryRule(
  rawInput: string,
  terms: string[],
  safeCompounds: string[] = [],
): void {
  const cleanedKey = stripNaturalDietaryPrefix(rawInput);
  if (!cleanedKey || terms.length === 0) return;
  const normTerms = Array.from(new Set(terms.map(normalizeVietnameseText).filter(Boolean)));
  const normSafe = Array.from(new Set(safeCompounds.map(normalizeVietnameseText).filter(Boolean)));
  COMPILED_CUSTOM_RULES.set(cleanedKey, { terms: normTerms, safeCompounds: normSafe });
  const asciiKey = toAsciiSearchKey(cleanedKey);
  if (asciiKey && !AMBIGUOUS_ASCII_KEYS.has(asciiKey)) {
    COMPILED_CUSTOM_RULES.set(asciiKey, { terms: normTerms, safeCompounds: normSafe });
  }
}

export function isTermKnownDeterministically(rawInput: string): boolean {
  const lc = stripNaturalDietaryPrefix(rawInput);
  if (!lc) return true;
  if (lc === 'bơ') return true;
  const ascii = toAsciiSearchKey(lc);
  return Boolean(
    TRIGGER_TO_GROUP.has(lc) ||
      ASCII_FALLBACK_TO_GROUP.has(ascii) ||
      CATALOG_TERM_EXPANSION.has(lc) ||
      CATALOG_ASCII_EXPANSION.has(ascii) ||
      COMPILED_CUSTOM_RULES.has(lc) ||
      COMPILED_CUSTOM_RULES.has(ascii),
  );
}

export interface ExclusionRule {
  rawInput: string;
  terms: string[];
  normAsciiTerms: string[];
  safeCompounds: string[];
}

export interface ExpandedExclusions {
  allergyRules: ExclusionRule[];
  dislikeRules: ExclusionRule[];
  flatAllergyTerms: string[];
  flatExcludedNorms: string[];
}

function buildRuleForSingleInput(raw: string): ExclusionRule | null {
  const lc = stripNaturalDietaryPrefix(raw);
  if (!lc) return null;
  const ascii = toAsciiSearchKey(lc);

  if (lc === 'bơ') {
    const group = EXCLUSION_GROUPS.avocado;
    const terms = group.terms.map(normalizeVietnameseText);
    return {
      rawInput: raw,
      terms,
      normAsciiTerms: terms.map(normalizeName),
      safeCompounds: (group.safeCompounds ?? []).map(normalizeVietnameseText),
    };
  }

  const directGroupKey = TRIGGER_TO_GROUP.get(lc) ?? ASCII_FALLBACK_TO_GROUP.get(ascii);
  if (directGroupKey && EXCLUSION_GROUPS[directGroupKey]) {
    const group = EXCLUSION_GROUPS[directGroupKey];
    const terms = group.terms.map(normalizeVietnameseText);
    return {
      rawInput: raw,
      terms,
      normAsciiTerms: terms.map(normalizeName),
      safeCompounds: (group.safeCompounds ?? []).map(normalizeVietnameseText),
    };
  }

  const compiled = COMPILED_CUSTOM_RULES.get(lc) ?? COMPILED_CUSTOM_RULES.get(ascii);
  if (compiled) {
    return {
      rawInput: raw,
      terms: compiled.terms,
      normAsciiTerms: compiled.terms.map(normalizeName),
      safeCompounds: compiled.safeCompounds,
    };
  }

  const catalogFamily = CATALOG_TERM_EXPANSION.get(lc) ?? CATALOG_ASCII_EXPANSION.get(ascii);
  if (catalogFamily) {
    return {
      rawInput: raw,
      terms: catalogFamily,
      normAsciiTerms: catalogFamily.map(normalizeName),
      safeCompounds: [],
    };
  }

  return {
    rawInput: raw,
    terms: [lc],
    normAsciiTerms: [ascii],
    safeCompounds: [],
  };
}

export function expandDietaryExclusions(
  allergies: string[] = [],
  dislikes: string[] = [],
): ExpandedExclusions {
  const allergyRules = allergies
    .map(buildRuleForSingleInput)
    .filter((r): r is ExclusionRule => r !== null);
  const dislikeRules = dislikes
    .map(buildRuleForSingleInput)
    .filter((r): r is ExclusionRule => r !== null);

  const flatAllergyTerms = Array.from(new Set(allergyRules.flatMap((r) => r.terms)));
  // Chỉ truyền các khóa name_norm không mơ hồ dấu vào SQL (lớp hậu kiểm code sẽ kiểm tra giữ nguyên dấu 100%)
  const AMBIGUOUS_NORMS = new Set(['bo', 'ca', 'me', 'thom', 'dua']);
  const flatExcludedNorms = Array.from(
    new Set(
      [...allergyRules, ...dislikeRules]
        .flatMap((r) => r.normAsciiTerms)
        .filter((n) => n && !AMBIGUOUS_NORMS.has(n)),
    ),
  );

  return {
    allergyRules,
    dislikeRules,
    flatAllergyTerms,
    flatExcludedNorms,
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const REGEX_CACHE = new Map<string, RegExp>();

function getWordBoundaryRegex(term: string): RegExp {
  let cached = REGEX_CACHE.get(term);
  if (!cached) {
    cached = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(term)}(?![\\p{L}\\p{N}])`, 'iu');
    REGEX_CACHE.set(term, cached);
  }
  return cached;
}

export function textMatchesExclusionRule(rawText: string, rule: ExclusionRule): boolean {
  let cleaned = normalizeVietnameseText(rawText);
  if (!cleaned) return false;

  for (const safe of rule.safeCompounds) {
    if (cleaned.includes(safe)) {
      cleaned = cleaned.replace(getWordBoundaryRegex(safe), ' ');
    }
  }

  for (const term of rule.terms) {
    if (getWordBoundaryRegex(term).test(cleaned)) {
      return true;
    }
  }

  // Hỗ trợ người dùng gõ tiếng Việt không dấu cho cụm từ tự nhập đủ dài (>= 5 ký tự hoặc >= 2 từ, không mơ hồ)
  const cleanedAscii = toAsciiSearchKey(cleaned);
  if (cleanedAscii) {
    for (const asciiTerm of rule.normAsciiTerms) {
      if (
        asciiTerm &&
        !AMBIGUOUS_ASCII_KEYS.has(asciiTerm) &&
        (asciiTerm.length >= 5 || asciiTerm.includes(' ')) &&
        getWordBoundaryRegex(asciiTerm).test(cleanedAscii)
      ) {
        return true;
      }
    }
  }
  return false;
}

export interface CheckableRecipeShape {
  name: string;
  name_vi?: string;
  name_en?: string;
  allergens?: string[];
  ingredients?: { name: string; name_vi?: string; name_en?: string }[];
}

export interface SafetyCheckResult {
  safe: boolean;
  violatedAllergy: boolean;
  violatedDislike: boolean;
  matchedInput?: string;
}

export function isRecipeSafeForExclusions(
  recipe: CheckableRecipeShape,
  exclusions: ExpandedExclusions,
  options?: { ignoreDislikes?: boolean },
): SafetyCheckResult {
  const textSurfaces: string[] = [
    recipe.name,
    recipe.name_vi ?? '',
    recipe.name_en ?? '',
    ...(recipe.allergens ?? []),
    ...(recipe.ingredients ?? []).flatMap((ing) => [
      ing.name,
      ing.name_vi ?? '',
      ing.name_en ?? '',
    ]),
  ].filter(Boolean);

  for (const rule of exclusions.allergyRules) {
    for (const surface of textSurfaces) {
      if (textMatchesExclusionRule(surface, rule)) {
        return {
          safe: false,
          violatedAllergy: true,
          violatedDislike: false,
          matchedInput: rule.rawInput,
        };
      }
    }
  }

  if (!options?.ignoreDislikes) {
    for (const rule of exclusions.dislikeRules) {
      for (const surface of textSurfaces) {
        if (textMatchesExclusionRule(surface, rule)) {
          return {
            safe: false,
            violatedAllergy: false,
            violatedDislike: true,
            matchedInput: rule.rawInput,
          };
        }
      }
    }
  }

  return {
    safe: true,
    violatedAllergy: false,
    violatedDislike: false,
  };
}
