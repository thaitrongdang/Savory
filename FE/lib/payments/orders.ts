import { randomInt } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Cart, CartItem, Store } from '@/lib/contract';

/** Hết hạn mã QR (màn thanh toán đếm ngược). Hết hạn chỉ là gợi ý trên UI: tiền về muộn vẫn được ghi nhận. */
export const ORDER_TTL_MS = 15 * 60_000;
/** Giả lập giao hàng sau khi đã thanh toán. */
const DELIVERING_AFTER_MS = 5_000;
const DELIVERED_AFTER_MS = 30_000;

// Bỏ 0/O, 1/I để người dùng gõ tay nội dung chuyển khoản không nhầm.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PAY_CODE_PREFIX = 'SV';
const PAY_CODE_RE = /SV[A-HJ-NP-Z2-9]{6}/;

export type OrderStatus = 'pending' | 'paid' | 'delivering' | 'delivered';

export type OrderView = {
  order_id: string;
  status: OrderStatus;
  store: Store;
  total_vnd: number;
  pay_code: string;
  qr_url: string;
  bank_account: string;
  bank_code: string;
  items: CartItem[];
  created_at: string;
  expires_at: string;
  paid_at?: string;
  delivered_at?: string;
};

type OrderRow = {
  id: string;
  user_id: string;
  plan_id: string | null;
  store: Store;
  items: CartItem[];
  total_vnd: number;
  status: OrderStatus;
  pay_code: string;
  created_at: string;
  paid_at: string | null;
  delivered_at: string | null;
};

const ORDER_COLUMNS = 'id, user_id, plan_id, store, items, total_vnd, status, pay_code, created_at, paid_at, delivered_at';

export function newPayCode(): string {
  let code = PAY_CODE_PREFIX;
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** Tìm mã thanh toán trong nội dung chuyển khoản (ngân hàng có thể thêm chữ, bỏ dấu cách, đổi hoa/thường). */
export function extractPayCode(...texts: (string | null | undefined)[]): string | null {
  for (const t of texts) {
    if (!t) continue;
    const m = t.toUpperCase().replace(/[\s.\-_]/g, '').match(PAY_CODE_RE);
    if (m) return m[0];
  }
  return null;
}

export function bankInfo() {
  return {
    account: process.env.SEPAY_BANK_ACCOUNT?.trim() ?? '',
    code: process.env.SEPAY_BANK_CODE?.trim() ?? '',
  };
}

export function qrUrl(total: number, payCode: string): string {
  const { account, code } = bankInfo();
  const q = new URLSearchParams({ acc: account, bank: code, amount: String(total), des: payCode });
  return `https://qr.sepay.vn/img?${q.toString()}`;
}

function toView(row: OrderRow): OrderView {
  const { account, code } = bankInfo();
  return {
    order_id: row.id,
    status: row.status,
    store: row.store,
    total_vnd: row.total_vnd,
    pay_code: row.pay_code,
    qr_url: qrUrl(row.total_vnd, row.pay_code),
    bank_account: account,
    bank_code: code,
    items: row.items ?? [],
    created_at: row.created_at,
    expires_at: new Date(new Date(row.created_at).getTime() + ORDER_TTL_MS).toISOString(),
    ...(row.paid_at ? { paid_at: row.paid_at } : {}),
    ...(row.delivered_at ? { delivered_at: row.delivered_at } : {}),
  };
}

/** Các dòng được mua: bỏ món đã có ở nhà và món người dùng bỏ tick. */
export function purchasedItems(cart: Cart, excludeIngredientIds: string[] = []): CartItem[] {
  const excluded = new Set(excludeIngredientIds);
  return cart.items.filter((i) => !i.in_pantry && !excluded.has(i.ingredient_id));
}

export async function createOrder(
  admin: SupabaseClient,
  input: { userId: string; planId: string; store: Store; items: CartItem[] },
): Promise<OrderView> {
  const total = input.items.reduce((s, i) => s + i.line_total_vnd, 0);
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await admin
      .from('orders')
      .insert({
        user_id: input.userId,
        plan_id: input.planId,
        store: input.store,
        items: input.items,
        total_vnd: total,
        status: 'pending',
        pay_code: newPayCode(),
      })
      .select(ORDER_COLUMNS)
      .single();
    if (!error) return toView(data as OrderRow);
    if (error.code !== '23505') throw error; // trùng pay_code (rất hiếm): sinh mã khác
  }
  throw new Error('Không sinh được mã thanh toán duy nhất');
}

/**
 * Đọc đơn của user. Giả lập giao hàng: đã thanh toán > 5 giây → 'delivering', > 30 giây → 'delivered'
 * (cập nhật luôn vào DB khi màn thanh toán poll).
 */
export async function getOrderForUser(admin: SupabaseClient, userId: string, orderId: string): Promise<OrderView | null> {
  const { data, error } = await admin
    .from('orders')
    .select(ORDER_COLUMNS)
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    if (error.code === '22P02') return null; // id không phải uuid
    throw error;
  }
  if (!data) return null;
  const row = data as OrderRow;

  if (row.paid_at && (row.status === 'paid' || row.status === 'delivering')) {
    const since = Date.now() - new Date(row.paid_at).getTime();
    const next: OrderStatus | null =
      since > DELIVERED_AFTER_MS ? 'delivered' : since > DELIVERING_AFTER_MS && row.status === 'paid' ? 'delivering' : null;
    if (next && next !== row.status) {
      const patch = next === 'delivered' ? { status: next, delivered_at: new Date().toISOString() } : { status: next };
      const { data: updated } = await admin
        .from('orders')
        .update(patch)
        .eq('id', row.id)
        .in('status', ['paid', 'delivering'])
        .select(ORDER_COLUMNS)
        .maybeSingle();
      if (updated) return toView(updated as OrderRow);
    }
  }
  return toView(row);
}

export async function findOrderIdByPayCode(admin: SupabaseClient, payCode: string): Promise<string | null> {
  const { data, error } = await admin.from('orders').select('id').eq('pay_code', payCode).maybeSingle();
  if (error) throw error;
  return (data?.id as string | undefined) ?? null;
}

export type ConfirmResult = 'paid' | 'duplicate' | 'already_paid' | 'insufficient' | 'not_found';

/** Xác nhận thanh toán qua hàm SQL confirm_order_payment (migration 005). Dùng chung cho webhook và nút giả lập. */
export async function confirmPayment(
  admin: SupabaseClient,
  input: { orderId: string; txnId: string; amountVnd: number; raw?: unknown; provider?: string },
): Promise<ConfirmResult> {
  const { data, error } = await admin.rpc('confirm_order_payment', {
    p_order: input.orderId,
    p_txn_id: input.txnId,
    p_amount: input.amountVnd,
    p_raw: input.raw ?? null,
    p_provider: input.provider ?? 'sepay',
  });
  if (error) throw error;
  return data as ConfirmResult;
}
