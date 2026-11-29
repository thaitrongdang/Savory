import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { REMEMBER_COOKIE } from './remember';

/**
 * Supabase client phía server (Server Component, Route Handler) theo phiên đăng nhập
 * của người dùng (cookie). Chịu RLS: chỉ đọc/ghi dữ liệu của chính user.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Không ghi nhớ đăng nhập → bỏ hạn dùng để cookie phiên hết khi đóng trình duyệt.
          const sessionOnly = cookieStore.get(REMEMBER_COOKIE)?.value === '0';
          try {
            for (const { name, value, options } of cookiesToSet) {
              const opts = { ...options };
              if (sessionOnly && value) {
                delete opts.maxAge;
                delete opts.expires;
              }
              cookieStore.set(name, value, opts);
            }
          } catch {
            // Gọi từ Server Component (không ghi được cookie): bỏ qua, route handler sẽ làm mới phiên.
          }
        },
      },
    },
  );
}

/** Ghi lựa chọn "Ghi nhớ đăng nhập" trước khi tạo phiên (phải gọi trước signIn...). */
export async function setRememberChoice(remember: boolean) {
  const cookieStore = await cookies();
  if (remember) cookieStore.delete(REMEMBER_COOKIE);
  else
    cookieStore.set(REMEMBER_COOKIE, '0', {
      path: '/',
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });
}
