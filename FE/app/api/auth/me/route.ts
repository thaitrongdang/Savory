import { createClient } from '@/lib/supabase/server';
import { handle, json } from '../../_lib/http';
import { toSessionUser } from '../../_lib/session-user';

/** GET /api/auth/me → { user } hoặc { user: null } khi chưa đăng nhập (không trả 401 để FE kiểm tra nhẹ nhàng). */
export const GET = handle(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return json({ user: data.user ? toSessionUser(data.user) : null });
});
