import { createAdminClient } from '@/lib/supabase/admin';
import { generateWeeklyPlan } from '../../_lib/ai';
import { isDemoUser, requireUser } from '../../_lib/auth';
import { ApiError, handle, json, readJson } from '../../_lib/http';
import { requireProfile } from '../../_lib/profile';
import { enforceRateLimit } from '../../_lib/rate-limit';
import { GeneratePlanSchema } from '../../_lib/schemas';
import { currentWeekStart } from '../../_lib/week';

export const maxDuration = 60;

/**
 * POST /api/plan/generate  { budget_vnd? } → WeeklyPlan
 * profile → generateWeeklyPlan() → lưu meal_plans (active, plan cũ → done)
 * + wallet_ledger 'budget' cho tuần (trong 1 transaction, hàm SQL activate_plan).
 */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { budget_vnd, locale } = GeneratePlanSchema.parse(await readJson(req));
  await enforceRateLimit(user.id, 'ai_plan', { limit: isDemoUser(user.email) ? 60 : 10 });

  const profile = await requireProfile(supabase, user.id);
  const budget = budget_vnd ?? profile.weekly_budget_vnd;

  const started = Date.now();
  let plan;
  try {
    plan = await generateWeeklyPlan(user.id, profile, budget, locale);
  } catch (err) {
    console.error('[plan/generate] AI lỗi', err);
    throw new ApiError(502, 'AI_FAILED', 'AI đang bận, chưa tạo được thực đơn. Vui lòng thử lại sau giây lát.');
  }
  console.info(`[plan/generate] user=${user.id} ${Date.now() - started}ms meals=${plan.meals.length}`);

  const weekStart = plan.week_start || currentWeekStart();
  const admin = createAdminClient();
  const { data: planId, error } = await admin.rpc('activate_plan', {
    p_user: user.id,
    p_week_start: weekStart,
    p_budget: budget,
    p_est_cost: plan.est_cost_vnd,
    p_plan: { ...plan, week_start: weekStart, budget_vnd: budget },
  });
  if (error) throw error;

  return json({ ...plan, plan_id: planId as string, week_start: weekStart, budget_vnd: budget });
});
