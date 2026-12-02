import { requireUser } from '../../_lib/auth';
import { cartForInlinePlan, cartForPlan } from '../../_lib/cart';
import { handle, json, readJson } from '../../_lib/http';
import { CartFromPlanSchema } from '../../_lib/schemas';

export const maxDuration = 30;

/**
 * POST /api/cart/from-plan → Cart (không truyền store → chọn siêu thị rẻ nhất)
 * - { plan_id, store? }: thực đơn đã lưu của người dùng đăng nhập.
 * - { plan: { meals }, pantry_items?, store? }: thực đơn của tài khoản dùng thử (không lưu DB);
 *   server tính giỏ từ đúng các món gửi kèm với giá siêu thị thật, không đọc/ghi dữ liệu người dùng.
 */
export const POST = handle(async (req: Request) => {
  const { plan_id, plan, pantry_items, store } = CartFromPlanSchema.parse(await readJson(req));
  if (plan_id) {
    const { supabase, user } = await requireUser();
    return json(await cartForPlan(supabase, user.id, plan_id, store));
  }
  return json(await cartForInlinePlan(plan!, store, pantry_items));
});
