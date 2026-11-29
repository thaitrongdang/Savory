import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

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
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Gọi từ Server Component (không ghi được cookie): bỏ qua, route handler sẽ làm mới phiên.
          }
        },
      },
    },
  );
}
