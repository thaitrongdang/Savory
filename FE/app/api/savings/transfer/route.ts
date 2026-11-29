import { createAdminClient } from '@/lib/supabase/admin';
import { InsufficientRemainingError, getWallet, transferToSavings, walletWeekStart } from '@/lib/wallet/ledger';
import { requireUser } from '../../_lib/auth';
import { ApiError, handle, json, readJson } from '../../_lib/http';
import { enforceRateLimit } from '../../_lib/rate-limit';
import { SavingsTransferSchema } from '../../_lib/schemas';
import { currentWeekStart } from '../../_lib/week';

const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

/**
 * POST /api/savings/transfer { amount_vnd } → Wallet (đã cập nhật)
 * Chỉ khi amount_vnd ≤ remaining_vnd. Ghi wallet_ledger (to_savings, âm) + savings_ledger (dương)
 * trong một giao dịch (hàm SQL transfer_to_savings, migration 004).
 */
export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { amount_vnd } = SavingsTransferSchema.parse(await readJson(req));
  await enforceRateLimit(user.id, 'savings', { limit: 30 });

  const week = await walletWeekStart(supabase, user.id, currentWeekStart());
  try {
    await transferToSavings(createAdminClient(), user.id, week, amount_vnd);
  } catch (err) {
    if (err instanceof InsufficientRemainingError) {
      throw new ApiError(
        400,
        'INSUFFICIENT_REMAINING',
        err.remaining > 0
          ? `Số tiền vượt quá phần còn lại của tuần (${vnd(err.remaining)}).`
          : 'Tuần này không còn tiền dư để chuyển vào tiết kiệm.',
      );
    }
    throw err;
  }
  return json(await getWallet(supabase, user.id, week));
});
