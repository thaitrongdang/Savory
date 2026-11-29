import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { getRecipe } from '../../_lib/ai';
import { errors, handle, json } from '../../_lib/http';

const Query = z.object({
  servings: z.coerce.number().int().min(1).max(50).optional(),
});

/** GET /api/recipes/[id]?servings=4 → Recipe (nguyên liệu đã scale theo khẩu phần) */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { servings } = Query.parse({ servings: req.nextUrl.searchParams.get('servings') ?? undefined });
  try {
    if (servings) return json(await getRecipe(id, servings));
    // servings không truyền → trả đúng theo base_servings của món
    const probe = await getRecipe(id, 1);
    return json(probe.base_servings === 1 ? probe : await getRecipe(id, probe.base_servings));
  } catch (err) {
    if (err instanceof Error && /NOT_FOUND/i.test(err.message)) throw errors.notFound('công thức');
    throw err;
  }
});
