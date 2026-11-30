import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRecipe } from '../../_lib/ai';
import { errors, handle, json } from '../../_lib/http';

const Query = z.object({
  servings: z.coerce.number().int().min(1).max(50).optional(),
  locale: z.enum(['vi', 'en']).optional(),
});

/**
 * Điểm trung bình và số lượt chấm THẬT của món (mọi người dùng). Chỉ trả con số tổng hợp,
 * không lộ ai chấm; đọc bằng service role vì RLS chỉ cho mỗi người xem lượt chấm của mình.
 */
async function ratingStats(recipeId: string): Promise<{ rating_avg: number | null; rating_count: number }> {
  if (!z.string().uuid().safeParse(recipeId).success) return { rating_avg: null, rating_count: 0 };
  const { data, error } = await createAdminClient()
    .from('ratings')
    .select('stars')
    .eq('recipe_id', recipeId)
    .limit(5000);
  if (error || !data?.length) return { rating_avg: null, rating_count: 0 };
  const sum = data.reduce((s, r) => s + Number(r.stars), 0);
  return { rating_avg: Math.round((sum / data.length) * 10) / 10, rating_count: data.length };
}

/** GET /api/recipes/[id]?servings=4&locale=vi|en → Recipe (nguyên liệu đã scale theo khẩu phần) + điểm đánh giá thật */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { servings, locale } = Query.parse({
    servings: req.nextUrl.searchParams.get('servings') ?? undefined,
    locale: req.nextUrl.searchParams.get('locale') ?? undefined,
  });
  try {
    const statsPromise = ratingStats(id);
    let recipe;
    if (servings) recipe = await getRecipe(id, servings, locale);
    else {
      // servings không truyền → trả đúng theo base_servings của món
      const probe = await getRecipe(id, 1, locale);
      recipe = probe.base_servings === 1 ? probe : await getRecipe(id, probe.base_servings, locale);
    }
    return json({ ...recipe, ...(await statsPromise) });
  } catch (err) {
    if (err instanceof Error && /NOT_FOUND/i.test(err.message)) throw errors.notFound('công thức');
    throw err;
  }
});
