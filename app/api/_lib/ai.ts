/**
 * Điểm nối duy nhất giữa API route và phần AI của Đăng (PROJECT.md mục 6.4).
 *
 * KHI ĐĂNG MERGE `lib/ai/index.ts`: thay dòng export bên dưới bằng
 *     export * from '@/lib/ai';
 * (hoặc chỉ re-export những hàm đã xong, phần còn lại giữ từ './ai-fallback').
 */
export {
  generateWeeklyPlan,
  swapMeal,
  getRecipe,
  updateTasteProfile,
  getTasteProfile,
  estimateIngredientCost,
} from './ai-fallback';
