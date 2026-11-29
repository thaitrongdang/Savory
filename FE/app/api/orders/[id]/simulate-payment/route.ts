import { createAdminClient } from '@/lib/supabase/admin';
import { confirmPayment, getOrderForUser } from '@/lib/payments/orders';
import { requireUser } from '../../../_lib/auth';
import { errors, handle, json } from '../../../_lib/http';

/**
 * POST /api/orders/[id]/simulate-payment — nút "Giả lập thanh toán" cho mọi tài khoản đã đăng nhập
 * (BGK tự đăng ký vẫn thử trọn luồng mà không cần chuyển khoản thật).
 * An toàn vì chỉ tìm đơn theo user_id của chính người gọi: không xác nhận được đơn của người khác.
 * Gọi cùng hàm xác nhận như webhook SePay; mã giao dịch cố định `SIM-<order_id>` nên bấm nhiều lần
 * cũng chỉ ghi sổ một lần.
 */
export const POST = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { user } = await requireUser();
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
