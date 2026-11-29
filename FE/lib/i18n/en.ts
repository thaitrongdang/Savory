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
  'Đậu phộng': 'Peanuts',
  'Hải sản': 'Seafood',
  Sữa: 'Dairy',
  Trứng: 'Eggs',
  'Lúa mì': 'Wheat',
  'Đậu nành': 'Soy',
  'Hạt cây': 'Tree nuts',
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
  return lang === 'en' ? (ALLERGEN_EN[vi] ?? vi) : vi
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
