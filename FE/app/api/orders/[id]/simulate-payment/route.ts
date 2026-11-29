import { createAdminClient } from '@/lib/supabase/admin';
import { confirmPayment, getOrderForUser } from '@/lib/payments/orders';
import { isDemoUser, requireUser } from '../../../_lib/auth';
import { ApiError, errors, handle, json } from '../../../_lib/http';

/**
 * POST /api/orders/[id]/simulate-payment — nút "Giả lập thanh toán", CHỈ cho tài khoản demo.
 * Gọi cùng hàm xác nhận như webhook SePay (dự phòng lúc trình diễn khi webhook chưa về).
 */
export const POST = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { user } = await requireUser();
  if (!isDemoUser(user.email)) {
    throw new ApiError(403, 'FORBIDDEN', 'Chỉ tài khoản dùng thử mới được giả lập thanh toán.');
  }
  const admin = createAdminClient();
  const order = await getOrderForUser(admin, user.id, id);
  if (!order) throw errors.notFound('đơn hàng');

  await confirmPayment(admin, {
    orderId: order.order_id,
    txnId: `SIM-${order.order_id}`,
    amountVnd: order.total_vnd,
    raw: { simulated: true, at: new Date().toISOString() },
    provider: 'simulated',
  });
  return json(await getOrderForUser(admin, user.id, id));
});
