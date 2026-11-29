import { NextResponse } from 'next/server';
import { createClient, setRememberChoice } from '@/lib/supabase/server';

/**
 * GET /auth/callback?code=...&next=/workspace — Supabase chuyển về đây sau khi đăng nhập Google.
 * Đổi `code` lấy phiên (PKCE: code verifier nằm trong cookie do trình duyệt ghi lúc bấm nút Google).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const nextParam = url.searchParams.get('next') ?? '/workspace';
  // Chỉ cho chuyển hướng trong cùng site (chặn open redirect kiểu //evil.com).
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/workspace';

  if (code) {
    await setRememberChoice(url.searchParams.get('remember') !== '0');
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const dest = new URL(next, url.origin);
      dest.searchParams.set('oauth', '1');
      return NextResponse.redirect(dest);
    }
  }
  return NextResponse.redirect(new URL('/workspace?auth_error=google', url.origin));
}
