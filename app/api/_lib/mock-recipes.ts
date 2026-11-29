import type { MealType, Recipe } from '@/lib/types';

/**
 * Công thức mẫu dự phòng khi DB chưa có món (trước khi Đăng seed recipes).
 * id cố định dạng UUID để đi qua validate.
 */
export type MockRecipe = Recipe & {
  meal_type: MealType[];
  allergens: string[];
  diet_tags: string[];
};

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const MOCK_RECIPES: MockRecipe[] = [
  {
    id: id(1),
    name: 'Bánh mì trứng ốp la',
    meal_type: ['breakfast'],
    allergens: ['trứng', 'gluten'],
    diet_tags: ['vegetarian'],
    cook_time_min: 10,
    base_servings: 2,
    ingredients: [
      { name: 'Bánh mì', qty: 2, unit: 'cái' },
      { name: 'Trứng gà', qty: 4, unit: 'cái' },
      { name: 'Dưa leo', qty: 100, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Làm nóng chảo với ít dầu, ốp trứng lòng đào.', minutes: 4 },
      { n: 2, text: 'Nướng bánh mì cho giòn, kẹp trứng và dưa leo.', minutes: 4 },
    ],
    macros: { kcal: 420, protein_g: 18, carb_g: 48, fat_g: 16 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(2),
    name: 'Cháo gà hành gừng',
    meal_type: ['breakfast', 'dinner'],
    allergens: [],
    diet_tags: [],
    cook_time_min: 40,
    base_servings: 2,
    ingredients: [
      { name: 'Gạo tẻ', qty: 120, unit: 'g' },
      { name: 'Đùi gà', qty: 300, unit: 'g' },
      { name: 'Gừng', qty: 20, unit: 'g' },
      { name: 'Hành lá', qty: 30, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Vo gạo, nấu cùng 1,2 lít nước đến khi nở bung.', minutes: 25 },
      { n: 2, text: 'Luộc gà với gừng, xé nhỏ, cho vào cháo.', minutes: 12 },
      { n: 3, text: 'Nêm vừa ăn, rắc hành lá.', minutes: 3 },
    ],
    macros: { kcal: 380, protein_g: 26, carb_g: 46, fat_g: 9 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(3),
    name: 'Xôi đậu xanh',
    meal_type: ['breakfast'],
    allergens: [],
    diet_tags: ['vegetarian', 'vegan'],
    cook_time_min: 45,
    base_servings: 2,
    ingredients: [
      { name: 'Gạo nếp', qty: 200, unit: 'g' },
      { name: 'Đậu xanh', qty: 80, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Ngâm nếp và đậu xanh (nên ngâm từ tối hôm trước).', minutes: 5 },
      { n: 2, text: 'Hấp nếp trộn đậu xanh đến khi chín dẻo.', minutes: 40 },
    ],
    macros: { kcal: 450, protein_g: 13, carb_g: 92, fat_g: 3 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(4),
    name: 'Thịt kho trứng',
    meal_type: ['lunch', 'dinner'],
    allergens: ['trứng'],
    diet_tags: [],
    cook_time_min: 50,
    base_servings: 4,
    ingredients: [
      { name: 'Ba rọi heo', qty: 500, unit: 'g' },
      { name: 'Trứng vịt', qty: 4, unit: 'cái' },
      { name: 'Nước dừa', qty: 400, unit: 'ml' },
      { name: 'Nước mắm', qty: 30, unit: 'ml' },
    ],
    steps: [
      { n: 1, text: 'Ướp thịt với nước mắm, đường 20 phút.', minutes: 20 },
      { n: 2, text: 'Luộc trứng, bóc vỏ.', minutes: 10 },
      { n: 3, text: 'Kho thịt với nước dừa, cho trứng vào, kho lửa nhỏ.', minutes: 30 },
    ],
    macros: { kcal: 520, protein_g: 28, carb_g: 8, fat_g: 42 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(5),
    name: 'Canh chua cá lóc',
    meal_type: ['lunch', 'dinner'],
    allergens: ['cá'],
    diet_tags: [],
    cook_time_min: 30,
    base_servings: 4,
    ingredients: [
      { name: 'Cá lóc', qty: 500, unit: 'g' },
      { name: 'Cà chua', qty: 200, unit: 'g' },
      { name: 'Thơm', qty: 200, unit: 'g' },
      { name: 'Giá đỗ', qty: 150, unit: 'g' },
      { name: 'Me chua', qty: 30, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Làm sạch cá, cắt khúc.', minutes: 8 },
      { n: 2, text: 'Nấu nước me, cho thơm, cà chua vào.', minutes: 8 },
      { n: 3, text: 'Thả cá, nêm chua ngọt, cho giá đỗ rồi tắt bếp.', minutes: 10 },
    ],
    macros: { kcal: 260, protein_g: 30, carb_g: 16, fat_g: 8 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(6),
    name: 'Rau muống xào tỏi',
    meal_type: ['lunch', 'dinner'],
    allergens: [],
    diet_tags: ['vegetarian', 'vegan', 'eat_clean'],
    cook_time_min: 10,
    base_servings: 4,
    ingredients: [
      { name: 'Rau muống', qty: 500, unit: 'g' },
      { name: 'Tỏi', qty: 20, unit: 'g' },
      { name: 'Dầu ăn', qty: 20, unit: 'ml' },
    ],
    steps: [
      { n: 1, text: 'Nhặt rau, rửa sạch, để ráo.', minutes: 5 },
      { n: 2, text: 'Phi tỏi thơm, xào rau lửa lớn, nêm vừa ăn.', minutes: 4 },
    ],
    macros: { kcal: 90, protein_g: 4, carb_g: 7, fat_g: 6 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(7),
    name: 'Gà kho gừng',
    meal_type: ['lunch', 'dinner'],
    allergens: [],
    diet_tags: ['high_protein'],
    cook_time_min: 35,
    base_servings: 4,
    ingredients: [
      { name: 'Đùi gà', qty: 600, unit: 'g' },
      { name: 'Gừng', qty: 40, unit: 'g' },
      { name: 'Nước mắm', qty: 30, unit: 'ml' },
    ],
    steps: [
      { n: 1, text: 'Chặt gà miếng vừa ăn, ướp nước mắm, gừng.', minutes: 15 },
      { n: 2, text: 'Kho lửa nhỏ đến khi nước sệt lại.', minutes: 20 },
    ],
    macros: { kcal: 340, protein_g: 32, carb_g: 4, fat_g: 21 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(8),
    name: 'Đậu hũ sốt cà chua',
    meal_type: ['lunch', 'dinner'],
    allergens: ['đậu nành'],
    diet_tags: ['vegetarian', 'vegan'],
    cook_time_min: 20,
    base_servings: 4,
    ingredients: [
      { name: 'Đậu hũ', qty: 600, unit: 'g' },
      { name: 'Cà chua', qty: 300, unit: 'g' },
      { name: 'Hành lá', qty: 20, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Cắt đậu miếng vuông, chiên vàng.', minutes: 10 },
      { n: 2, text: 'Xào cà chua thành sốt, cho đậu vào rim.', minutes: 8 },
    ],
    macros: { kcal: 230, protein_g: 16, carb_g: 9, fat_g: 14 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
  {
    id: id(9),
    name: 'Canh bí đỏ thịt bằm',
    meal_type: ['lunch', 'dinner'],
    allergens: [],
    diet_tags: [],
    cook_time_min: 25,
    base_servings: 4,
    ingredients: [
      { name: 'Bí đỏ', qty: 500, unit: 'g' },
      { name: 'Thịt heo xay', qty: 200, unit: 'g' },
      { name: 'Hành lá', qty: 20, unit: 'g' },
    ],
    steps: [
      { n: 1, text: 'Xào sơ thịt bằm, thêm nước, đun sôi.', minutes: 8 },
      { n: 2, text: 'Cho bí đỏ vào nấu mềm, nêm nếm, rắc hành.', minutes: 15 },
    ],
    macros: { kcal: 210, protein_g: 13, carb_g: 18, fat_g: 10 },
    source: 'seed',
    source_name: 'Savory (món mẫu)',
  },
];
