import { createAdminClient } from '@/lib/supabase/admin';
import { buildCartFromPlan } from '@/lib/payments/cart';
import { estimateIngredientCost, getRecipe } from '../../_lib/ai';
import { requireUser } from '../../_lib/auth';
import { handle, json, readJson } from '../../_lib/http';
import { requirePlan } from '../../_lib/plan';
import { getProfile } from '../../_lib/profile';
import { CartFromPlanSchema } from '../../_lib/schemas';

export const maxDuration = 30;

/** POST /api/cart/from-plan { plan_id, store? } → Cart (không truyền store → chọn siêu thị rẻ nhất) */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { plan_id, store } = CartFromPlanSchema.parse(await readJson(req));
  const [plan, profile] = await Promise.all([
    requirePlan(supabase, user.id, plan_id),
    getProfile(supabase, user.id),
  ]);
  const cart = await buildCartFromPlan(
    plan,
    { store, pantryItems: profile?.pantry_items },
    { admin: createAdminClient(), getRecipe, estimateIngredientCost },
  );
  return json(cart);
});
