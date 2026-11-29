import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { bankInfo, confirmPayment, extractPayCode, findOrderIdByPayCode } from '@/lib/payments/orders';
import { ApiError, handle, json, readJson } from '../../_lib/http';

/** Payload SePay gửi khi có giao dịch (chỉ lấy các trường cần dùng). */
const SepayPayload = z.object({
  id: z.union([z.number(), z.string()]),
  transferType: z.string(),
  transferAmount: z.coerce.number(),
  accountNumber: z.string().nullish(),
  code: z.string().nullish(),
  content: z.string().nullish(),
  description: z.string().nullish(),
});

const digest = (s: string) => createHash('sha256').update(s).digest();

/** So khớp `Authorization: Apikey <SEPAY_API_KEY>` (thời gian so sánh không phụ thuộc nội dung). */
function authorized(header: string | null): boolean {
  const key = process.env.SEPAY_API_KEY?.trim();
  if (!key) throw new ApiError(503, 'WEBHOOK_DISABLED', 'Chưa cấu hình SEPAY_API_KEY.');
  const m = header?.match(/^\s*apikey\s+(.+?)\s*$/i);
  if (!m) return false;
  return timingSafeEqual(digest(m[1]), digest(key));
}

/**
 * POST /api/webhooks/sepay
 * - Sai / thiếu API key → 401.
 * - Chỉ xử lý tiền vào (transferType = 'in') vào đúng tài khoản của đội.
 * - Tìm pay_code (SVxxxxxx) trong code / content / description → xác nhận thanh toán.
 * - Idempotent theo id giao dịch SePay (sepay_txn_id unique): gửi lại không ghi 2 lần.
 * Luôn trả { success: true } cho giao dịch hợp lệ dù không khớp đơn, để SePay không gửi lại mãi.
 */
export const POST = handle(async (req: Request) => {
  if (!authorized(req.headers.get('authorization'))) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sai API key webhook.');
  }
  const p = SepayPayload.parse(await readJson(req));
  const txnId = `sepay:${p.id}`;

  if (p.transferType.toLowerCase() !== 'in') return json({ success: true, result: 'ignored_out' });

  const { account } = bankInfo();
  if (account && p.accountNumber && p.accountNumber !== account) {
    return json({ success: true, result: 'ignored_other_account' });
  }

  const payCode = extractPayCode(p.code, p.content, p.description);
  if (!payCode) {
    console.warn('[sepay] không tìm thấy mã thanh toán', txnId);
    return json({ success: true, result: 'no_pay_code' });
  }

  const admin = createAdminClient();
  const orderId = await findOrderIdByPayCode(admin, payCode);
  if (!orderId) {
    console.warn('[sepay] mã thanh toán không khớp đơn nào', payCode, txnId);
    return json({ success: true, result: 'order_not_found' });
  }

  const result = await confirmPayment(admin, {
    orderId,
    txnId,
    amountVnd: Math.round(p.transferAmount),
    raw: p,
  });
  console.info('[sepay]', txnId, payCode, result);
  return json({ success: true, result });
});
