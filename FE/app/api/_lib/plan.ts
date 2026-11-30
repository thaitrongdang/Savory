import type { SupabaseClient } from '@supabase/supabase-js';
import type { WeeklyPlan } from '@/lib/contract';
import { errors } from './http';

type PlanRow = { id: string; plan_json: WeeklyPlan; budget_vnd: number; est_cost_vnd: number; week_start: string };

function toPlan(row: PlanRow): WeeklyPlan {
  return {
    ...row.plan_json,
    plan_id: row.id,
    week_start: row.week_start,
    budget_vnd: row.budget_vnd,
    est_cost_vnd: row.est_cost_vnd,
  };
}

export async function getActivePlan(supabase: SupabaseClient, userId: string): Promise<WeeklyPlan | null> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('id, plan_json, budget_vnd, est_cost_vnd, week_start')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  if (error) throw error;
  return data ? toPlan(data as PlanRow) : null;
}

export async function requirePlan(supabase: SupabaseClient, userId: string, planId: string): Promise<WeeklyPlan> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('id, plan_json, budget_vnd, est_cost_vnd, week_start')
    .eq('user_id', userId)
    .eq('id', planId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw errors.notFound('thực đơn');
  return toPlan(data as PlanRow);
}

/** Tối đa 8 tuần gần nhất (đang dùng + đã xong) cho lịch tháng; không gồm bản nháp. */
export async function listRecentPlans(
  supabase: SupabaseClient,
  userId: string,
): Promise<Array<WeeklyPlan & { status: 'active' | 'done' }>> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('id, plan_json, budget_vnd, est_cost_vnd, week_start, status')
    .eq('user_id', userId)
    .in('status', ['active', 'done'])
    .order('week_start', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(8);
  if (error) throw error;
  // Một tuần có thể bị lên lại nhiều lần: chỉ giữ bản mới nhất (ưu tiên bản đang dùng).
  const byWeek = new Map<string, PlanRow & { status: 'active' | 'done' }>();
  for (const row of (data ?? []) as Array<PlanRow & { status: 'active' | 'done' }>) {
    const prev = byWeek.get(row.week_start);
    if (!prev || (row.status === 'active' && prev.status !== 'active')) byWeek.set(row.week_start, row);
  }
  return [...byWeek.values()].map((row) => ({ ...toPlan(row), status: row.status }));
}
