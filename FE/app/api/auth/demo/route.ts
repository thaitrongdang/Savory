import { createClient } from '@/lib/supabase/server';
import { ApiError, handle, json } from '../../_lib/http';

/**
 * POST /api/auth/demo → đăng nhập nhanh tài khoản demo (nút "Dùng thử nhanh" ở màn đăng nhập).
 * Mật khẩu demo chỉ nằm ở biến môi trường server (DEMO_EMAIL, DEMO_PASSWORD), không lộ ra trình duyệt.
 * Phiên được ghi vào cookie; sau đó frontend điều hướng tới /workspace.
 */
export const POST = handle(async () => {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) {
    throw new ApiError(503, 'DEMO_DISABLED', 'Tài khoản dùng thử chưa được cấu hình.');
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new ApiError(502, 'DEMO_LOGIN_FAILED', 'Không đăng nhập được tài khoản dùng thử. Vui lòng thử lại.');
  }
  return json({ ok: true, user_id: data.user.id });
});
