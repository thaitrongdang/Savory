import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile } from '@/lib/contract';
import { errors } from './http';

const COLUMNS =
  'household_size, adults, kids, diet, cuisines, cuisine_subregions, allergies, dislikes, pantry_items, meals, days, equipment, cook_time_max_min, weekly_budget_vnd, goal, keep_goal_simple, macro_targets';

/** Đọc profile của user (qua client theo phiên, chịu RLS). Không có → null. */
export async function getProfile(supabase: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { ...data, household_size: Number(data.household_size) } as Profile;
}

export async function requireProfile(supabase: SupabaseClient, userId: string): Promise<Profile> {
  const p = await getProfile(supabase, userId);
  if (!p) throw errors.badRequest('Bạn chưa khai báo hồ sơ ăn uống. Hãy hoàn tất onboarding trước.', 'PROFILE_REQUIRED');
  return p;
}
