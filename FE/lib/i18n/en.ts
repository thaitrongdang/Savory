import type { Lang } from '@/state/LanguageContext'
import type { MealSlot } from '@/lib/types'
import { DAY_LONG, DAY_SHORT, SLOT_LABEL } from '@/lib/format'

const RECIPE_TITLES_EN: Record<string, string> = {
  'ga-chien-sa': 'Air-Fried Lemongrass Chicken',
  'thit-kho-trung': 'Braised Pork, Eggs & Greens Soup',
  'pho-bo': 'Homemade Rare Beef Pho',
  'dau-sot-ca': 'Braised Tofu in Tomato Sauce',
  'ca-kho-to': 'Caramelized Fish with Green Pepper',
  'canh-chua-ca': 'Vietnamese Sweet & Sour Fish Soup',
  'trung-chien-rau': 'Pork Omelette & Morning Glory',
  'banh-mi-op-la': 'Skillet Fried Eggs & Banh Mi',
  'yen-mach-trai-cay': 'Milk Oats with Fresh Fruit',
  'mi-y-bo-bam': 'Spaghetti Bolognese',
  'salad-uc-ga': 'Pan-Seared Chicken Breast Salad',
  'com-tron-han': 'Korean Bibimbap Rice Bowl',
}

const ALLERGEN_EN: Record<string, string> = {
  Tôm: 'Shrimp',
  Cua: 'Crab',
  Cá: 'Fish',
  'Đậu phộng': 'Peanuts',
  'Hải sản': 'Seafood',
  Sữa: 'Dairy',
  Trứng: 'Eggs',
  Gluten: 'Gluten',
  'Lúa mì': 'Wheat',
  'Đậu nành': 'Soy',
  'Hạt cây': 'Tree nuts',
}

export const PANTRY_EN: Record<string, string> = {
  Muối: 'Salt',
  Đường: 'Sugar',
  'Nước mắm': 'Fish sauce',
  'Dầu ăn': 'Cooking oil',
  'Hạt nêm': 'Seasoning powder',
  Tiêu: 'Black pepper',
  Tỏi: 'Garlic',
  Gạo: 'Rice',
  'Trứng gà': 'Eggs',
  'Thịt heo': 'Pork',
  'Ức gà': 'Chicken breast',
  'Hành tím': 'Shallots',
  'Cà chua': 'Tomatoes',
  'Hành tỏi': 'Onion & garlic',
  'Hành lá': 'Scallions',
  'Cải xanh': 'Leafy greens',
  'Mì Ý': 'Pasta',
  'Bún khô': 'Dry noodles',
  'Đậu hũ': 'Tofu',
  'Đậu phụ': 'Tofu',
  'Sữa tươi': 'Fresh milk',
  'Cà rốt': 'Carrots',
}

const TASTE_TAG_EN: Record<string, string> = {
  'món việt nam': 'Vietnamese',
  'việt nam': 'Vietnamese',
  'món á đông': 'East Asian',
  'á đông': 'East Asian',
  'món âu – mỹ': 'Western',
  'món âu - mỹ': 'Western',
  'âu – mỹ': 'Western',
  'món miền bắc': 'Northern VN',
  'miền bắc': 'Northern VN',
  'món miền trung': 'Central VN',
  'miền trung': 'Central VN',
  'món miền nam': 'Southern VN',
  'miền nam': 'Southern VN',
  'hàn quốc': 'Korean',
  'nhật bản': 'Japanese',
  'thái lan': 'Thai',
  'trung hoa': 'Chinese',
  'mì ý': 'Pasta',
  'áp chảo': 'Pan-seared',
  salad: 'Salad',
  sandwich: 'Sandwich',
  'bình thường': 'Regular',
  'eat clean': 'Eat Clean',
  'giàu đạm': 'High Protein',
  'ăn chay': 'Vegetarian',
  'thuần chay': 'Vegan',
  keto: 'Keto',
  'low-carb': 'Low-Carb',
  'địa trung hải': 'Mediterranean',
  'ít đường': 'Low Sugar',
  'nồi chiên': 'Air Fryer',
  'cơm nhà': 'Home-style',
  'nhanh gọn': 'Quick & Easy',
  'ít calo': 'Low Calorie',
  'canh ngon': 'Soup',
  'bữa sáng': 'Breakfast',
  'dưới 30 phút': 'Under 30 min',
  'hành tây': 'Onion',
  'đồ cay': 'Spicy food',
  'ớt cay': 'Spicy chili',
  'khổ qua': 'Bitter melon',
  'mướp đắng': 'Bitter melon',
  'nội tạng': 'Offal',
  nấm: 'Mushrooms',
  'rau mùi': 'Cilantro',
  'mắm tôm': 'Shrimp paste',
  'cần tây': 'Celery',
  gừng: 'Ginger',
  'quá mặn': 'Too salty',
  'quá ngọt': 'Too sweet',
  'quá cay': 'Too spicy',
  'quá dầu mỡ': 'Too oily',
  'khó nấu': 'Too complex',
  'tốn thời gian': 'Too time-consuming',
}

const CATEGORY_EN: Record<string, string> = {
  'Thịt & cá': 'Meat & Fish',
  'Trứng & đậu': 'Eggs & Tofu',
  'Rau củ': 'Vegetables',
  'Khô & gia vị': 'Pantry & Seasoning',
  'Đồ khô & gia vị': 'Pantry & Seasoning',
  'Trái cây & sữa': 'Fruit & Dairy',
  'Nguyên liệu chính': 'Main Ingredients',
  'Gia vị & rau thơm': 'Aromatics & Seasonings',
}

const CART_ITEM_EN: Record<string, string> = {
  'Đùi gà góc tư': 'Chicken leg quarters',
  'Thịt ba chỉ': 'Pork belly',
  'Thịt bò thăn': 'Beef tenderloin',
  'Cá basa & cá lóc': 'Basa & snakehead fish',
  'Trứng gà ta': 'Free-range chicken eggs',
  'Đậu phụ': 'Fresh tofu',
  'Cà chua Đà Lạt': 'Da Lat tomatoes',
  'Rau muống & rau thơm': 'Morning glory & fresh herbs',
  'Gạo ST25': 'ST25 jasmine rice',
  'Sả, hành, tỏi': 'Lemongrass, shallots & garlic',
}

export const DAY_SHORT_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const DAY_LONG_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const SLOT_LABEL_EN: Record<MealSlot, string> = { sang: 'Breakfast', trua: 'Lunch', toi: 'Dinner' }

export function trRecipeTitle(id: string, viTitle: string, lang: Lang) {
  return lang === 'en' ? (RECIPE_TITLES_EN[id] ?? viTitle) : viTitle
}

export function trAllergen(vi: string, lang: Lang) {
  if (lang !== 'en') return vi
  const direct = ALLERGEN_EN[vi]
  if (direct) return direct
  const key = vi.trim().toLowerCase()
  const hit = Object.entries(ALLERGEN_EN).find(([k]) => k.toLowerCase() === key)
  return hit ? hit[1] : vi
}

export function trPantryItem(vi: string, lang: Lang) {
  if (lang !== 'en') return vi
  const direct = PANTRY_EN[vi]
  if (direct) return direct
  const key = vi.trim().toLowerCase()
  const hit = Object.entries(PANTRY_EN).find(([k]) => k.toLowerCase() === key)
  return hit ? hit[1] : vi
}

export function trTasteTag(vi: string, lang: Lang) {
  if (lang !== 'en') return vi
  const key = vi.trim().toLowerCase()
  return TASTE_TAG_EN[key] ?? trAllergen(vi, lang)
}

function trReasonClause(clause: string): string {
  const c = clause.trim()
  if (!c) return c
  const rated = c.match(/^Bạn từng chấm\s+(\d+)\s+sao$/i)
  if (rated) return `You rated this ${rated[1]}★`

  const taste = c.match(/^Hợp khẩu vị\s+(.+)$/i)
  if (taste) {
    const sub = trTasteTag(taste[1], 'en')
    return `Matches your ${sub} taste`
  }

  const pantry = c.match(/^Tận dụng\s+(.+?)\s+có sẵn$/i)
  if (pantry) {
    const item = trPantryItem(pantry[1], 'en').toLowerCase()
    return `Uses on-hand ${item}`
  }

  if (/^Ít calo,\s*hợp mục tiêu giảm cân$/i.test(c)) return 'Low-calorie, fits weight-loss goal'

  const protein = c.match(/^(\d+)g đạm mỗi phần$/i)
  if (protein) return `${protein[1]}g protein per serving`

  if (/^Dùng nồi chiên không dầu của bạn$/i.test(c)) return 'Uses your air fryer'

  const time = c.match(/^(\d+)\s*phút,\s*trong giới hạn\s*(\d+)\s*phút$/i)
  if (time) return `${time[1]} min, within your ${time[2]}-min limit`

  const allergy = c.match(/^Không chứa\s+(.+)$/i)
  if (allergy) {
    const items = allergy[1]
      .split(',')
      .map((s) => trAllergen(s.trim(), 'en').toLowerCase())
      .join(', ')
    return `Free of ${items}`
  }

  if (/^Cân bằng dinh dưỡng và vừa ngân sách$/i.test(c)) return 'Balanced nutrition & within budget'

  return c
}

export function trMealReason(viReason: string, reasonEn: string | undefined, lang: Lang) {
  if (lang !== 'en') return viReason
  if (reasonEn) return reasonEn
  return viReason
    .split(' · ')
    .map(trReasonClause)
    .join(' · ')
}

export function trCategory(vi: string, lang: Lang) {
  return lang === 'en' ? (CATEGORY_EN[vi] ?? vi) : vi
}

export function trDayShort(day: number, lang: Lang) {
  return lang === 'en' ? (DAY_SHORT_EN[day] ?? DAY_SHORT[day]) : DAY_SHORT[day]
}

export function trDayLong(day: number, lang: Lang) {
  return lang === 'en' ? (DAY_LONG_EN[day] ?? DAY_LONG[day]) : DAY_LONG[day]
}

export function trSlot(slot: MealSlot, lang: Lang) {
  return lang === 'en' ? SLOT_LABEL_EN[slot] : SLOT_LABEL[slot]
}

export function trTxLabel(viLabel: string, lang: Lang) {
  if (lang !== 'en') return viLabel
  const surplusMatch = viLabel.match(/^Dư ngân sách tuần\s+(.+)$/i)
  if (surplusMatch) return `Budget surplus · Week ${surplusMatch[1]}`
  const groceryMatch = viLabel.match(/^Đi chợ\s+(.+)$/i)
  if (groceryMatch) return `Groceries · ${groceryMatch[1]}`
  if (viLabel === 'Thanh toán giỏ hàng') return 'Grocery cart payment'
  if (viLabel === 'Chuyển vào sổ tiết kiệm') return 'Moved to savings'
  if (viLabel === 'Ngân sách tuần') return 'Weekly budget'
  const saveMatch = viLabel.match(/^Tiết kiệm\s+(.+)$/i)
  if (saveMatch) return `Savings · ${saveMatch[1]}`
  return viLabel
}

export function trCartItemName(viName: string, nameEn: string | undefined, lang: Lang) {
  if (lang !== 'en') return viName
  return nameEn || CART_ITEM_EN[viName] || viName
}

export function trCartQty(viQty: string, qtyEn: string | undefined, lang: Lang) {
  if (lang !== 'en') return viQty
  if (qtyEn) return qtyEn
  return viQty
    .replace(/\bquả\b/gi, 'pcs')
    .replace(/\bbìa\b/gi, 'blocks')
    .replace(/\bbó\b/gi, 'bunches')
    .replace(/\btúi\b/gi, 'pack')
    .replace(/\bgói\b/gi, 'pack')
    .replace(/\bhộp\b/gi, 'box')
    .replace(/\bchai\b/gi, 'bottle')
    .replace(/\bcủ\b/gi, 'bulbs')
    .replace(/\btrái\b/gi, 'pcs')
    .replace(/\blít\b/gi, 'L')
}

/** Nhãn món (thời gian nấu, vùng miền) sinh ra ở mappers bằng tiếng Việt. */
const TAG_EN: Record<string, string> = {
  'Dưới 30 phút': 'Under 30 min',
  'Đậm đà cơm nhà': 'Hearty home-style',
  'Miền Bắc': 'Northern',
  'Miền Trung': 'Central',
  'Miền Nam': 'Southern',
  'Tây Nguyên': 'Central Highlands',
}

export function trTag(vi: string, lang: Lang) {
  return lang === 'en' ? (TAG_EN[vi] ?? vi) : vi
}

const STORE_EN: Record<string, string> = {
  'Siêu thị GO!': 'GO! Supermarket',
}

export function trStoreName(vi: string, lang: Lang) {
  return lang === 'en' ? (STORE_EN[vi] ?? vi) : vi
}
