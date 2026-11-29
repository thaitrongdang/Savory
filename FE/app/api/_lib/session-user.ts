import type { User } from '@supabase/supabase-js';
import { isDemoUser } from './auth';

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  provider: string;
  is_demo: boolean;
}

/** Thông tin hiển thị của user đăng nhập (không chứa token hay dữ liệu nhạy cảm). */
export function toSessionUser(user: User): SessionUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const email = user.email ?? '';
  const name = [meta.full_name, meta.name].find(
    (v): v is string => typeof v === 'string' && v.trim().length > 0,
  );
  return {
    id: user.id,
    email,
    full_name: name?.trim() ?? email.split('@')[0],
    provider: (user.app_metadata?.provider as string | undefined) ?? 'email',
    is_demo: isDemoUser(email),
  };
}
