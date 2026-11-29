import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { REMEMBER_COOKIE } from '@/lib/supabase/remember';
import { handle, json } from '../../_lib/http';

/** POST /api/auth/logout → { ok: true }; xoá phiên Supabase trong cookie. */
export const POST = handle(async () => {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(REMEMBER_COOKIE);
  return json({ ok: true });
});
