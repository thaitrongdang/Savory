-- Savory · 005_order_payment: xác nhận thanh toán đơn hàng (Dũng).
-- Chạy sau 001–004. Không sửa bảng; chỉ thêm hàm.
--
-- Dùng chung cho webhook SePay và nút "Giả lập thanh toán" (tài khoản demo).
-- Trong MỘT giao dịch:
--  1. Ghi payments. sepay_txn_id là unique → webhook gửi lại cùng giao dịch không ghi 2 lần ('duplicate').
--  2. Đơn còn 'pending' và tổng các lần trả đủ → 'paid', paid_at = now().
--  3. Ghi wallet_ledger 'spend' (âm) cho tuần của plan gắn với đơn.
-- Kết quả trả về: 'paid' | 'duplicate' | 'already_paid' | 'insufficient' | 'not_found'.

create or replace function public.confirm_order_payment(
  p_order uuid,
  p_txn_id text,
  p_amount int,
  p_raw jsonb default null,
  p_provider text default 'sepay'
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order orders%rowtype;
  v_week date;
  v_inserted int;
begin
  select * into v_order from orders where id = p_order for update;
  if not found then
    return 'not_found';
  end if;

  insert into payments (order_id, provider, amount_vnd, raw, sepay_txn_id)
  values (p_order, p_provider, p_amount, p_raw, p_txn_id)
  on conflict (sepay_txn_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return 'duplicate';
  end if;

  if v_order.status <> 'pending' then
    return 'already_paid';
  end if;

  -- Chuyển thiếu rồi chuyển bù: xét tổng các lần trả cho đơn.
  if (select coalesce(sum(amount_vnd), 0) from payments where order_id = p_order) < v_order.total_vnd then
    return 'insufficient';
  end if;

  update orders set status = 'paid', paid_at = now() where id = p_order;

  select mp.week_start into v_week from meal_plans mp where mp.id = v_order.plan_id;
  if v_week is null then
    v_week := date_trunc('week', (now() at time zone 'Asia/Ho_Chi_Minh'))::date;
  end if;

  perform pg_advisory_xact_lock(hashtext('wallet:' || v_order.user_id::text));
  insert into wallet_ledger (user_id, week_start, type, amount_vnd, ref_id)
  values (v_order.user_id, v_week, 'spend', -v_order.total_vnd, p_order::text);

  return 'paid';
end;
$$;

revoke all on function public.confirm_order_payment(uuid, text, int, jsonb, text) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, int, jsonb, text) to service_role;
