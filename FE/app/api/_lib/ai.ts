/**
 * Điểm nối duy nhất giữa API route và phần AI (PROJECT.md mục 6.4).
 *
 * `@/lib/ai` (thư mục của Đăng) hiện là bản dự phòng Khoa viết, dùng 12 món có ảnh trong
 * `data/mock.ts` để màn FE hiển thị đúng. Khi Đăng thay nội dung `lib/ai/index.ts` bằng
 * RAG + OpenAI, các route tự dùng bản thật, không phải sửa file này.
 *
 * Riêng ước tính giá: dùng bảng giá thật Co.op/GO! (`store_prices`) cho tới khi
 * `estimateIngredientCost()` của Đăng đọc được `ingredient_prices`.
 */
import { createAdminClient } from '@/lib/supabase/admin';
import { estimateIngredientCostFromPrices } from '@/lib/payments/prices';
import type { Store } from '@/lib/contract';

export {
  generateWeeklyPlan,
  swapMeal,
  getRecipe,
  updateTasteProfile,
  getTasteProfile,
} from '@/lib/ai';

export async function estimateIngredientCost(
  ingredientId: string,
  qty: number,
  unit: string,
  store?: string,
): Promise<number> {
  return estimateIngredientCostFromPrices(createAdminClient(), ingredientId, qty, unit, store as Store | undefined);
}
