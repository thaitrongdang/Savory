import { createAdminClient } from '@/lib/supabase/admin';
import { swapMeal } from '../../_lib/ai';
import { isDemoUser, requireUser } from '../../_lib/auth';
import { ApiError, errors, handle, json, readJson } from '../../_lib/http';
import { requirePlan } from '../../_lib/plan';
import { requireProfile } from '../../_lib/profile';
import { enforceRateLimit } from '../../_lib/rate-limit';
import { SwapSchema } from '../../_lib/schemas';

export const maxDuration = 60;

/** POST /api/plan/swap { plan_id, day, meal } → WeeklyPlan (đổi 1 món, giữ ngân sách) */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { plan_id, day, meal, locale } = SwapSchema.parse(await readJson(req));
  await enforceRateLimit(user.id, 'ai_swap', { limit: isDemoUser(user.email) ? 100 : 20 });

  const [plan, profile] = await Promise.all([
    requirePlan(supabase, user.id, plan_id),
    requireProfile(supabase, user.id),
  ]);
  if (!plan.meals.some((m) => m.day === day && m.meal === meal)) throw errors.notFound('bữa ăn này trong thực đơn');

  let next;
  try {
    next = await swapMeal(plan, day, meal, profile, locale);
  } catch (err) {
    console.error('[plan/swap] AI lỗi', err);
    throw new ApiError(502, 'AI_FAILED', 'Chưa đổi được món. Vui lòng thử lại.');
  }
  const est = next.meals.reduce((s, m) => s + m.est_cost_vnd, 0);
  const updated = { ...next, plan_id, est_cost_vnd: est };

  const { error } = await createAdminClient()
    .from('meal_plans')
    .update({ plan_json: updated, est_cost_vnd: est })
    .eq('id', plan_id)
    .eq('user_id', user.id);
  if (error) throw error;
  return json(updated);
});
