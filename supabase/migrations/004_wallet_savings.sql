-- Savory · 004_wallet_savings: chuyển phần dư ngân sách tuần vào sổ tiết kiệm (Dũng).
-- Chạy sau 001, 002, 003. Không sửa bảng; chỉ thêm hàm.
--
-- Quy tắc (PROJECT.md mục 6, brief mục 5.4):
--  - Số dư ví = tổng wallet_ledger của tuần (không lưu số dư rời).
--  - Không chuyển quá phần còn lại của tuần.
--  - Ghi wallet_ledger (to_savings, âm) và savings_ledger (dương) trong CÙNG một giao dịch.
--  - Khoá theo user (advisory lock) để 2 lần bấm cùng lúc không vượt số còn lại.

create or replace function public.transfer_to_savings(
  p_user uuid,
  p_week_start date,
  p_amount int,
  p_note text default null
) returns int            -- phần còn lại của tuần sau khi chuyển
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining int;
  v_ref text := gen_random_uuid()::text;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'INVALID_AMOUNT' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext('wallet:' || p_user::text));

  select coalesce(sum(amount_vnd), 0) into v_remaining
    from wallet_ledger
   where user_id = p_user and week_start = p_week_start;

  if p_amount > v_remaining then
    raise exception 'INSUFFICIENT_REMAINING' using errcode = 'P0001', detail = v_remaining::text;
  end if;

  insert into wallet_ledger (user_id, week_start, type, amount_vnd, ref_id)
  values (p_user, p_week_start, 'to_savings', -p_amount, v_ref);

  insert into savings_ledger (user_id, amount_vnd, note, ref_id)
  values (p_user, p_amount, coalesce(p_note, 'Dư ngân sách tuần ' || to_char(p_week_start, 'DD/MM')), v_ref);

  return v_remaining - p_amount;
end;
$$;

revoke all on function public.transfer_to_savings(uuid, date, int, text) from public, anon, authenticated;
grant execute on function public.transfer_to_savings(uuid, date, int, text) to service_role;
