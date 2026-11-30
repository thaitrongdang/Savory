import { createAdminClient } from '@/lib/supabase/admin';
import { swapMeal } from '../../_lib/ai';
import { isDemoUser, requireUser } from '../../_lib/auth';
import { ApiError, errors, handle, json, readJson } from '../../_lib/http';
import { requirePlan } from '../../_lib/plan';
import { requireProfile } from '../../_lib/profile';
import { enforceRateLimit } from '../../_lib/rate-limit';
import { SwapSchema } from '../../_lib/schemas';

export const maxDuration = 60;

type Summaries = { summary?: string; summary_vi?: string; summary_en?: string };

/** Thay tổng giỏ và phần tiết kiệm cũ bằng số mới trong các câu tóm tắt (giữ nguyên câu chữ). */
function refreshSummaries(plan: Summaries, oldEst: number, newEst: number, budget: number): Summaries {
  if (oldEst === newEst) return {};
  const pairs = (fmt: (n: number) => string): [string, string][] => [
    [fmt(oldEst), fmt(newEst)],
    [fmt(Math.max(0, budget - oldEst)), fmt(Math.max(0, budget - newEst))],
  ];
  const vi = pairs((n) => `${n.toLocaleString('vi-VN')}đ`);
  const en = pairs((n) => `${n.toLocaleString('en-US')} VND`);
  const swapNums = (text: string | undefined, list: [string, string][]) =>
    text === undefined ? undefined : list.reduce((t, [a, b]) => t.split(a).join(b), text);
  const out: Summaries = {
    summary_vi: swapNums(plan.summary_vi, vi),
    summary_en: swapNums(plan.summary_en, en),
  };
  out.summary = plan.summary === plan.summary_en ? out.summary_en : swapNums(plan.summary, vi);
  return out;
}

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
  // Tóm tắt của planner ghi sẵn "tổng giỏ hàng X (tiết kiệm Y)": cập nhật theo tổng mới sau khi đổi món,
  // nếu không màn thực đơn hiện tổng mới ở vòng ngân sách nhưng câu tóm tắt vẫn là số cũ.
  const updated = {
    ...next,
    // Giữ ngày nấu thật của plan (ngày tự chọn) sau khi đổi món.
    ...(plan.cook_dates ? { cook_dates: plan.cook_dates } : {}),
    plan_id,
    est_cost_vnd: est,
    ...refreshSummaries(next, plan.est_cost_vnd, est, plan.budget_vnd),
  };

  const { error } = await createAdminClient()
    .from('meal_plans')
    .update({ plan_json: updated, est_cost_vnd: est })
    .eq('id', plan_id)
    .eq('user_id', user.id);
  if (error) throw error;
  return json(updated);
});
