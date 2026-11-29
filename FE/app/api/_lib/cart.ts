import type { SupabaseClient } from '@supabase/supabase-js';
import type { Store } from '@/lib/contract';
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
