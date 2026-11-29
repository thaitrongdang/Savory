// Kiểu dữ liệu phía backend (API routes, lib/payments, scripts).
// Nguồn chung là `lib/api/contracts.ts` (PROJECT.md mục 6.2) — file này chỉ đặt tên ngắn
// và thêm phần riêng của backend. Ai sửa contract phải báo cả nhóm.
//
// Khác so với PROJECT.md (brief 29/11):
//  - Giỏ hàng chỉ có 2 siêu thị 'coop' | 'go' (BHX, WinMart chặn lấy giá tự động).
//  - CartItem thêm `is_estimate?` (giá ước tính) và `in_pantry?` (đã có ở nhà).
//  - Cart thêm `store_totals?` để màn giỏ hàng so tổng 2 siêu thị.
import type {
  ApiCart,
  ApiCartItem,
  ApiMacroTargets,
  ApiPlanMeal,
  ApiProfile,
  ApiRecipe,
  ApiTasteProfile,
  ApiWallet,
  ApiWeeklyPlan,
} from './api/contracts';

export type Store = 'coop' | 'go';
export const STORES: Store[] = ['coop', 'go'];

export type MealType = 'breakfast' | 'lunch' | 'dinner';
export type Day = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MacroTargets = ApiMacroTargets;
// PROJECT.md 6.2: `diet: string` (AI của Đăng dùng thêm giá trị như 'pescatarian');
// zod ở /api/profile vẫn chỉ nhận 9 giá trị onboarding.
export type Profile = Omit<ApiProfile, 'diet'> & { diet: string };
export type PlanMeal = ApiPlanMeal;
export type WeeklyPlan = ApiWeeklyPlan;
export type Recipe = ApiRecipe;
export type TasteProfile = ApiTasteProfile;
export type Wallet = ApiWallet;

export type CartItem = Omit<ApiCartItem, 'store'> & {
  store: Store;
  is_estimate?: boolean;
  in_pantry?: boolean;
};

export type Cart = Omit<ApiCart, 'store' | 'items'> & {
  store: Store;
  items: CartItem[];
  store_totals?: Record<Store, number>;
};

/** Một dòng lịch sử ở màn Ví (gộp wallet_ledger của tuần + savings_ledger). */
export type WalletTransaction = {
  id: string;
  kind: 'budget' | 'spend' | 'to_savings';
  amount_vnd: number; // dấu theo sổ cái: budget +, spend −, to_savings −
  label: string;
  created_at: string;
};

/** `GET /api/wallet`: Wallet (PROJECT.md 6.2) + lịch sử giao dịch của tuần. */
export type WalletDetail = Wallet & { transactions: WalletTransaction[] };

export type ApiError ={ error: { code: string; message: string } };
