# Savory: Brief cho Claude Code (Dũng: frontend + backend/fintech)

> Nếu file nhiệm vụ `docs/tasks/dung-frontend-fintech.md` mâu thuẫn với brief này, **brief này thắng**.

## Bối cảnh

- Cuộc thi MoMo 2026, đề *Imagine the Future Workspace (Human Centered. AI Powered)*. Chủ đề: Trợ lý AI. BGK phải tự dùng thử được trên link online.
- Sản phẩm **Savory**: khai báo khẩu vị + ngân sách tuần → AI lên plan 7 ngày kèm công thức → giỏ hàng giá thật → thanh toán VietQR → tiền dư vào sổ tiết kiệm.
- Đội: Khoa (frontend: landing, khung điện thoại, onboarding, plan, recipe), Đăng (AI: `lib/ai/**`), **Dũng** (repo/Supabase/API/SePay/ví/tiết kiệm + màn cart, pay, wallet).

## Hạn và lịch

- **Hạn nộp 22h 1/12/2026, kế hoạch nộp 20h.**
- **29/11: AI lõi.** Nối `/api/plan/*`, `/api/recipes/[id]`, `/api/ratings`, `/api/taste`, bắt đầu `/api/cart/from-plan`. Mốc: nhập 600k → plan 7 ngày có công thức.
- **30/11: Fintech + chạy end-to-end.** Giỏ hàng, đơn, VietQR, webhook SePay, ví, sổ tiết kiệm.
- **1/12: Hoàn thiện.** 8–12h GUI + dữ liệu demo, **12h ngừng thêm tính năng**, 12–16h README/PDF/zip, 16–19h video, 20h nộp.
- Phần nào của 28/11 chưa xong (repo, migration, `/api/profile`, seed giá, tài khoản demo) thì làm bù trước.

## Stack đã chốt

- Next.js App Router + TypeScript + Tailwind, deploy **Vercel**.
- **Supabase**: Postgres + Auth + **pgvector 1536 chiều** (`text-embedding-3-small`). Migration ở `supabase/migrations/`.
- **OpenAI** (phần của Đăng trong `lib/ai`; Dũng chỉ gọi hàm ở PROJECT.md mục 6.4). Chưa có hàm thì dùng mock ở `lib/mocks/`.
- Route API mỏng, validate bằng zod, lỗi trả `{ error: { code, message } }` với message tiếng Việt.
- `lib/types.ts` và migration là chỗ dùng chung: sửa thì báo nhóm.

## Màu Savory (màn cart/pay/wallet)

| Vai trò | Mã |
|---|---|
| Nền kem ấm | `#FAF6F0` |
| Thẻ trắng | `#FFFFFF` |
| Chữ / nút đậm | `#191A18` |
| CTA cam đất | `#E84C2B` |
| Tiết kiệm xanh | `#15803D` |

Phong cách theo `docs/tasks/DESIGN.md`. Các màn nằm trong khung điện thoại 390×844 của Khoa (`/workspace`).

## Đã đổi so với file nhiệm vụ

1. **Chỉ 2 siêu thị: Co.op (`coop`) và GO! (`go`).** Bỏ BHX và WinMart khỏi giỏ hàng, logo, enum. Mỗi sản phẩm có icon link `url` mở trang sản phẩm thật.
2. **Bảng giá:** `docs/prices/seed_prices.sql` tạo bảng thô **`store_prices`** (3.621 sp: Co.op 1.310 + GO! 2.311). Map `store_prices` → `ingredient_prices` theo contract. Mapping tên nguyên liệu ↔ sản phẩm phối hợp với Đăng. Thiếu giá thì dùng giá trung vị theo `category`, ghi "giá ước tính". `docs/prices/coverage.md` ghi các dòng bị xếp sai nhóm.
3. **Thanh toán: VietQR qua SePay**, webhook xác nhận. QR: `https://qr.sepay.vn/img?acc=<STK>&bank=<MÃ_NH>&amount=<TỔNG>&des=<PAY_CODE>`. Webhook kiểm tra `Authorization: Apikey <SEPAY_API_KEY>` (sai → 401), idempotent theo `sepay_txn_id`. Có nút "Giả lập thanh toán" cho tài khoản demo.
4. **Sổ tiết kiệm là sổ cái trong app** (`wallet_ledger` + `savings_ledger`), số dư luôn tính từ tổng ledger, chuyển tiết kiệm không vượt số còn lại, ghi 2 bảng trong một transaction.

## Quy tắc git

- **Không commit `.env`, `.env.local` hay key nào.** Biến môi trường: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `SEPAY_API_KEY`, `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE`.
- Làm trên nhánh **`dung/backend`**, `git pull --rebase origin main` rồi push, mở **PR vào `main`**. PR nhỏ.
- **Từ 29/11 cả app nằm trong `FE/`.** Chỉ sửa: `FE/app/api/**`, `FE/app/workspace/{cart,pay,wallet}/**`, `FE/lib/payments/**`, `FE/lib/wallet/**`, `FE/lib/supabase/**`, `FE/scripts/seed-*.ts`, `supabase/migrations/**`. Không đụng `FE/lib/ai/**` (Đăng) và màn của Khoa.
- `main` luôn build được: chạy `npm run build` trước khi mở PR.
