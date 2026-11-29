import { getWallet, walletWeekStart } from '@/lib/wallet/ledger';
import { requireUser } from '../_lib/auth';
import { handle, json } from '../_lib/http';
import { currentWeekStart } from '../_lib/week';

/** GET /api/wallet → Wallet + transactions (lịch sử của tuần), tính từ sổ cái. */
export const GET = handle(async () => {
  const { supabase, user } = await requireUser();
  const week = await walletWeekStart(supabase, user.id, currentWeekStart());
  return json(await getWallet(supabase, user.id, week));
});
