import { requireUser } from '../../_lib/auth';
import { cartForPlan } from '../../_lib/cart';
import { handle, json, readJson } from '../../_lib/http';
import { CartFromPlanSchema } from '../../_lib/schemas';

export const maxDuration = 30;

/** POST /api/cart/from-plan { plan_id, store? } → Cart (không truyền store → chọn siêu thị rẻ nhất) */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { plan_id, store } = CartFromPlanSchema.parse(await readJson(req));
  return json(await cartForPlan(supabase, user.id, plan_id, store));
});
