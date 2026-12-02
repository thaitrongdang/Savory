import type { SupabaseClient } from '@supabase/supabase-js';
import type { Store, WeeklyPlan } from '@/lib/contract';
import { buildCartFromPlan } from '@/lib/payments/cart';
import { createAdminClient } from '@/lib/supabase/admin';
import { estimateIngredientCost, getRecipe } from './ai';
import { requirePlan } from './plan';
import { getProfile } from './profile';

/** Giỏ hàng của một plan, tính ở server (route giỏ hàng và route tạo đơn dùng chung). */
export async function cartForPlan(supabase: SupabaseClient, userId: string, planId: string, store?: Store) {
  const [plan, profile] = await Promise.all([requirePlan(supabase, userId, planId), getProfile(supabase, userId)]);
  return buildCartFromPlan(
    plan,
    { store, pantryItems: profile?.pantry_items },
    { admin: createAdminClient(), getRecipe, estimateIngredientCost },
  );
}

/**
 * Giỏ hàng cho thực đơn không lưu DB (tài khoản dùng thử): chỉ cần danh sách món + khẩu phần,
 * cùng cách tính giá như `cartForPlan`, không đụng tới dữ liệu người dùng.
 */
export async function cartForInlinePlan(
  plan: { plan_id?: string; meals: Array<{ recipe_id: string; servings: number }> },
  store?: Store,
  pantryItems?: string[],
) {
  const inline = { plan_id: plan.plan_id ?? 'ephemeral', meals: plan.meals } as unknown as WeeklyPlan;
  return buildCartFromPlan(inline, { store, pantryItems }, { admin: createAdminClient(), getRecipe, estimateIngredientCost });
}
