import { createAdminClient } from '@/lib/supabase/admin';
import { getOrderForUser } from '@/lib/payments/orders';
import { requireUser } from '../../_lib/auth';
import { errors, handle, json } from '../../_lib/http';

/**
 * GET /api/orders/[id] → { order_id, status, paid_at?, ... } (màn thanh toán poll 3 giây/lần).
 * Sau khi 'paid' tự chuyển 'delivering' → 'delivered' (giả lập giao hàng).
 */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { user } = await requireUser();
  const order = await getOrderForUser(createAdminClient(), user.id, id);
  if (!order) throw errors.notFound('đơn hàng');
  return json(order);
});
