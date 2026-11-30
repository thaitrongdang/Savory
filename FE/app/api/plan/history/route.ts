import { requireUser } from '../../_lib/auth';
import { handle, json } from '../../_lib/http';
import { listRecentPlans } from '../../_lib/plan';

/** GET /api/plan/history → các tuần đã lên thực đơn gần đây (tuần đang dùng + đã qua), mới nhất trước. */
export const GET = handle(async () => {
  const { supabase, user } = await requireUser();
  return json(await listRecentPlans(supabase, user.id));
});
