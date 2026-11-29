import { createAdminClient } from '@/lib/supabase/admin';
import { errors } from './http';

/**
 * Rate limit đơn giản theo bảng `api_usage` (chạy được trên serverless, không cần Redis).
 * Mặc định 10 lần/giờ/người cho mỗi bucket. Tài khoản demo được nới (BGK bấm nhiều).
 */
export async function enforceRateLimit(
  userId: string,
  bucket: string,
  { limit = 10, windowMinutes = 60 }: { limit?: number; windowMinutes?: number } = {},
) {
  const admin = createAdminClient();
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const { count, error } = await admin
    .from('api_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('bucket', bucket)
    .gte('created_at', since);
  if (error) {
    // Không để lỗi đếm chặn người dùng; chỉ ghi log.
    console.error('[rate-limit] lỗi đếm', error.message);
    return;
  }
  if ((count ?? 0) >= limit) throw errors.rateLimited();
  await admin.from('api_usage').insert({ user_id: userId, bucket });
}
