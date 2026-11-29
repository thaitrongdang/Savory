import { createAdminClient } from '@/lib/supabase/admin';
import { createClient, setRememberChoice } from '@/lib/supabase/server';
import { ApiError, handle, json, readJson } from '../../_lib/http';
import { RegisterSchema } from '../../_lib/schemas';
import { toSessionUser } from '../../_lib/session-user';

/**
 * POST /api/auth/register { full_name, email, password, remember } → 201 { user }
 * Tạo tài khoản Supabase thật (mỗi người một user_id, dữ liệu tách riêng nhờ RLS) rồi đăng nhập luôn.
 * Tạo bằng service role với email_confirm = true để BGK không phải chờ email xác nhận
 * (SMTP mặc định của Supabase chỉ gửi được vài email mỗi giờ).
 */
export const POST = handle(async (req: Request) => {
  const input = RegisterSchema.parse(await readJson(req));
  const admin = createAdminClient();
  const { error: createError } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.full_name },
  });
  if (createError) {
    if (createError.code === 'email_exists' || createError.status === 422) {
      throw new ApiError(409, 'EMAIL_TAKEN', 'Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.');
    }
    if (createError.code === 'weak_password') {
      throw new ApiError(400, 'WEAK_PASSWORD', 'Mật khẩu quá yếu. Hãy dùng mật khẩu dài hơn.');
    }
    throw createError;
  }

  await setRememberChoice(input.remember);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error || !data.user) {
    throw new ApiError(502, 'LOGIN_FAILED', 'Đã tạo tài khoản nhưng chưa đăng nhập được. Vui lòng đăng nhập lại.');
  }
  return json({ user: toSessionUser(data.user) }, 201);
});
