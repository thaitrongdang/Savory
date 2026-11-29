import { createClient, setRememberChoice } from '@/lib/supabase/server';
import { ApiError, handle, json, readJson } from '../../_lib/http';
import { LoginSchema } from '../../_lib/schemas';
import { toSessionUser } from '../../_lib/session-user';

/** POST /api/auth/login { email, password, remember } → { user }; phiên ghi vào cookie. */
export const POST = handle(async (req: Request) => {
  const input = LoginSchema.parse(await readJson(req));
  await setRememberChoice(input.remember);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error || !data.user) {
    if (error?.code === 'email_not_confirmed') {
      throw new ApiError(403, 'EMAIL_NOT_CONFIRMED', 'Email chưa được xác nhận. Hãy mở hộp thư để xác nhận.');
    }
    if (error?.status === 429) {
      throw new ApiError(429, 'RATE_LIMITED', 'Bạn thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút.');
    }
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }
  return json({ user: toSessionUser(data.user) });
});
