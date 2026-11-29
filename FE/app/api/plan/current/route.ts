import { requireUser } from '../../_lib/auth';
import { handle, json } from '../../_lib/http';
import { getActivePlan } from '../../_lib/plan';

/** GET /api/plan/current → WeeklyPlan | null */
export const GET = handle(async () => {
  const { supabase, user } = await requireUser();
  return json(await getActivePlan(supabase, user.id));
});
