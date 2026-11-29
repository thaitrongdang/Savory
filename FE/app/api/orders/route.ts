import { createAdminClient } from '@/lib/supabase/admin';
import { createOrder, purchasedItems } from '@/lib/payments/orders';
import { requireUser } from '../_lib/auth';
import { cartForPlan } from '../_lib/cart';
import { errors, handle, json, readJson } from '../_lib/http';
import { enforceRateLimit } from '../_lib/rate-limit';
import { CreateOrderSchema } from '../_lib/schemas';

export const maxDuration = 30;

/**
 * POST /api/orders { plan_id, store, exclude_ingredient_ids? }
 * → { order_id, total_vnd, pay_code, qr_url, ... } — đơn 'pending', tổng tiền tính lại ở server
 * (không dùng số tiền FE gửi lên).
 */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { plan_id, store, exclude_ingredient_ids } = CreateOrderSchema.parse(await readJson(req));
  await enforceRateLimit(user.id, 'orders', { limit: 30 });

  const cart = await cartForPlan(supabase, user.id, plan_id, store);
  const items = purchasedItems(cart, exclude_ingredient_ids);
  if (!items.length || items.every((i) => i.line_total_vnd <= 0)) {
    throw errors.badRequest('Giỏ hàng trống: hãy chọn ít nhất một món cần mua.', 'EMPTY_CART');
  }
  const order = await createOrder(createAdminClient(), { userId: user.id, planId: plan_id, store, items });
  return json(order, 201);
});
