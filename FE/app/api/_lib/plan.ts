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
