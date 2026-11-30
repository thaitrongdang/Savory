/**
 * Điểm nối duy nhất giữa API route và phần AI của Đăng (PROJECT.md mục 6.4).
 * `@/lib/ai`: RAG + OpenAI Structured Outputs + giá Co.op/GO! + học khẩu vị.
 * Route chỉ import 6 hàm contract từ đây, không import thẳng `@/lib/ai`.
 */
export {
  generateWeeklyPlan,
  swapMeal,
  getRecipe,
  updateTasteProfile,
  getTasteProfile,
  estimateIngredientCost,
} from '@/lib/ai';

export type { PlanProgressEvent, PlanStepId } from '@/lib/ai';
