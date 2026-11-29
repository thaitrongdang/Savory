import type { SupabaseClient } from '@supabase/supabase-js';
import type { WalletDetail, WalletTransaction } from '@/lib/contract';

/**
 * Ví bữa ăn tính hoàn toàn từ sổ cái (không lưu số dư rời):
 *  - budget_vnd        = tổng dòng 'budget' của tuần
 *  - spent_vnd         = −tổng dòng 'spend' của tuần
 *  - remaining_vnd     = tổng mọi dòng của tuần (budget + spend + to_savings)
 *  - savings_total_vnd = tổng savings_ledger (mọi tuần)
 */

type LedgerRow = { id: number; type: WalletTransaction['kind']; amount_vnd: number; ref_id: string | null; created_at: string };

const LABEL: Record<WalletTransaction['kind'], string> = {
  budget: 'Ngân sách tuần',
  spend: 'Thanh toán giỏ hàng',
  to_savings: 'Chuyển vào sổ tiết kiệm',
};

/** Tuần của ví = tuần của plan đang dùng; chưa có plan thì tuần hiện tại. */
export async function walletWeekStart(
  supabase: SupabaseClient,
  userId: string,
  fallbackWeekStart: string,
): Promise<string> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('week_start')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  if (error) throw error;
  return (data?.week_start as string | undefined) ?? fallbackWeekStart;
}

/** Đọc ví bằng client theo phiên (RLS: user chỉ đọc được sổ cái của mình). */
export async function getWallet(supabase: SupabaseClient, userId: string, weekStart: string): Promise<WalletDetail> {
  const [ledger, savings] = await Promise.all([
    supabase
      .from('wallet_ledger')
      .select('id, type, amount_vnd, ref_id, created_at')
      .eq('user_id', userId)
      .eq('week_start', weekStart)
      .order('created_at', { ascending: false }),
    supabase.from('savings_ledger').select('amount_vnd').eq('user_id', userId),
  ]);
  if (ledger.error) throw ledger.error;
  if (savings.error) throw savings.error;

  const rows = (ledger.data ?? []) as LedgerRow[];
  const sum = (t: LedgerRow['type']) => rows.filter((r) => r.type === t).reduce((s, r) => s + r.amount_vnd, 0);
  const budget = sum('budget');
  const spent = -sum('spend');
  const remaining = rows.reduce((s, r) => s + r.amount_vnd, 0);
  const savingsTotal = (savings.data ?? []).reduce((s, r) => s + (r.amount_vnd as number), 0);

  return {
    week_start: weekStart,
    budget_vnd: budget,
    spent_vnd: spent,
    remaining_vnd: remaining,
    savings_total_vnd: savingsTotal,
    transactions: rows.map((r) => ({
      id: String(r.id),
      kind: r.type,
      amount_vnd: r.amount_vnd,
      label: r.type === 'budget' && r.amount_vnd < 0 ? 'Điều chỉnh ngân sách tuần' : LABEL[r.type],
      created_at: r.created_at,
    })),
  };
}

export class InsufficientRemainingError extends Error {
  constructor(public remaining: number) {
    super('INSUFFICIENT_REMAINING');
  }
}

/** Chuyển tiền vào tiết kiệm qua hàm SQL `transfer_to_savings` (1 giao dịch, có khoá). Cần client service role. */
export async function transferToSavings(admin: SupabaseClient, userId: string, weekStart: string, amountVnd: number) {
  const { error } = await admin.rpc('transfer_to_savings', {
    p_user: userId,
    p_week_start: weekStart,
    p_amount: amountVnd,
  });
  if (!error) return;
  if (error.message?.includes('INSUFFICIENT_REMAINING')) {
    throw new InsufficientRemainingError(Number(error.details ?? 0));
  }
  throw error;
}
