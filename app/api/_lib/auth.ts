import { createClient } from '@/lib/supabase/server';
import { errors } from './http';

/** Lấy user đang đăng nhập (qua cookie). Chưa đăng nhập → 401. */
export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw errors.unauthorized();
  return { supabase, user: data.user };
}

export function isDemoUser(email: string | undefined | null) {
  const demo = process.env.DEMO_EMAIL;
  return !!demo && !!email && email.toLowerCase() === demo.toLowerCase();
}
