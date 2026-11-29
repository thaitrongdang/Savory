import { updateTasteProfile } from '../_lib/ai';
import { requireUser } from '../_lib/auth';
import { errors, handle, json, readJson } from '../_lib/http';
import { enforceRateLimit } from '../_lib/rate-limit';
import { RatingSchema } from '../_lib/schemas';

export const maxDuration = 30;

/**
 * POST /api/ratings { recipe_id, stars, comment? } → { ok: true }
 * Lưu đánh giá rồi gọi updateTasteProfile(). Cập nhật khẩu vị lỗi không làm hỏng lượt chấm.
 */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const input = RatingSchema.parse(await readJson(req));
  await enforceRateLimit(user.id, 'ratings', { limit: 60 });

  const { reasons, ...rating } = input;
  const comment = [reasons?.length ? `Lý do: ${reasons.join('; ')}` : '', rating.comment ?? '']
    .filter(Boolean)
    .join('. ');
  const { error } = await supabase
    .from('ratings')
    .insert({ user_id: user.id, ...rating, comment: comment || undefined });
  if (error) {
    // 23503: recipe_id không tồn tại · 22P02: không phải uuid
    if (error.code === '23503' || error.code === '22P02') throw errors.notFound('món ăn');
    throw error;
  }

  try {
    await updateTasteProfile(user.id);
  } catch (err) {
    console.error('[ratings] updateTasteProfile lỗi', err);
  }
  return json({ ok: true });
});
