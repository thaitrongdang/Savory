# Dũng — Frontend engineer (+ backend & fintech, tạm giao) — Savory

> Đọc [PROJECT.md](./PROJECT.md) trước, nhất là **mục 6 (contract)** và [DESIGN.md](./DESIGN.md). File này chỉ ghi phần việc của Dũng.
>
> ⚠️ **Đang chờ xác nhận:** đội chưa có người backend. Tạm thời Dũng giữ phần **Backend** (repo, Supabase, API, SePay, ví, sổ tiết kiệm) vì phần này gắn chặt với các màn fintech Dũng làm. Nếu đội chia lại, chỉ chuyển nguyên mục "Backend" bên dưới cho người khác; contract trong PROJECT.md không đổi.
>
> **Cập nhật mới từ FE (28/11):**
> - **Bảng màu Savory đã chốt (dùng chung cho màn Giỏ hàng, QR, Ví):** nền kem ấm `#FAF6F0`, thẻ trắng nổi `#FFFFFF`, chữ/nút đậm `#191A18`, CTA cam đất `#E84C2B`, tiết kiệm xanh `#15803D`.
> - **Schema & API `profiles`:** bổ sung các trường `adults`, `kids`, `cuisines`, `cuisine_subregions`, `pantry_items`, `meals`, `days`, `keep_goal_simple`, `macro_targets`; bỏ giới hạn cứng trần số người (validate `household_size >= 1`, `weekly_budget_vnd >= 100000`). Bảng `recipes` thêm cột `source_name`.
> - **Màn Giỏ hàng (`/workspace/cart`):** hiển thị **logo 4 siêu thị** (BHX, GO!, Co.op Online, WinMart) và **icon đường dẫn (`url`)** trên từng sản phẩm để người dùng bấm qua link sản phẩm thật của siêu thị kiểm chứng giá.
>   → **Đã đổi (brief 29/11): chỉ còn 2 siêu thị Co.op (`coop`) và GO! (`go`)**, vì BHX và WinMart chặn lấy giá tự động.

## Tiến độ (cập nhật 29/11 tối)

**Supabase (project `savory`) — đã chạy:**
- `001_init.sql`: đủ bảng mục 6.1, RLS, hàm `activate_plan`.
- `002_store_prices.sql`: nạp qua SQL Editor theo 10 phần nhỏ (file gốc quá lớn cho SQL Editor). Bảng `store_prices` có 3.621 sp (Co.op 1.310, GO! 2.311), RLS chỉ đọc.
  Hai migration này **chạy tay**, chưa ghi vào lịch sử migration của Supabase CLI. Nếu sau này dùng `npx supabase db push --remote`, chạy trước: `npx supabase migration repair --status applied 001 002 --remote`.
- Tài khoản demo đã tạo bằng `scripts/seed-demo.ts` (2 người lớn + 1 trẻ, 600k/tuần, dị ứng tôm). Email/mật khẩu nằm trong `.env.local`, không commit.

**API đã chạy thử với tài khoản demo trên Supabase thật:** `auth/demo`, `profile`, `plan/generate|current|swap`, `recipes/[id]`, `taste`, `cart/from-plan`. Tạo plan 2 lần trong tuần chỉ có 1 dòng `budget` 600k trong `wallet_ledger`.

**Đang chờ:**
- Đăng: seed `recipes` + `ingredients` (lúc đó `POST /api/ratings` và `scripts/seed-prices.ts` mới chạy thật được), `lib/ai/index.ts`.
- Giỏ hàng với plan mẫu ra ~1,24 triệu so với ngân sách 600k: chi phí ước tính của plan phải khớp giá thật (việc của `generateWeeklyPlan()`).

**Đã gộp API vào app `FE/` (29/11 tối):** một app, một lần deploy Vercel (Root = `FE`). 9 route thật đã thay route mock; `orders`, `wallet`, `savings/transfer`, `webhooks/sepay` vẫn là mock của Khoa, thay ngày 30/11. Màn giỏ hàng FE còn dùng dữ liệu giả 4 siêu thị — làm lại với API + 2 siêu thị ngày 30/11.

## Phạm vi

**Backend**
- Repo, Vercel, Supabase (Auth, migration trong `supabase/migrations/`)
- `app/api/**` — route mỏng, gọi `lib/ai` (của Đăng) và `lib/payments`, `lib/wallet`
- `lib/types.ts` (chủ file, ai sửa phải báo)
- SePay: tạo mã VietQR, nhận webhook, đối soát
- Ví bữa ăn + sổ tiết kiệm (sổ cái)
- `scripts/seed-prices.ts`, tài khoản demo

**Frontend**
- `app/workspace/cart/`, `app/workspace/pay/[orderId]/`, `app/workspace/wallet/` (nằm trong khung điện thoại của Khoa)

**Bài nộp**: PDF hướng dẫn 1 trang, README, file .zip, người bấm nộp.

---

## Thứ 7, 28/11 — Nền móng

**Sáng** (làm sớm nhất, cả đội chờ)
- [ ] Tạo repo Next.js (App Router, TypeScript, Tailwind), push GitHub, mời Khoa + Đăng.
- [ ] Deploy lên Vercel, tạo project Supabase, đặt biến môi trường (danh sách ở PROJECT.md mục 5).
- [x] Tạo `lib/supabase/{client,server}.ts`, `lib/types.ts` (copy từ PROJECT.md mục 6.2), thư mục `lib/mocks/`.
- [ ] Gửi nhóm: link repo, link Vercel, key Supabase (qua kênh riêng, không dán vào file).

**Chiều**
- [x] Migration `001_init.sql`: bật `vector`, tạo đủ bảng ở PROJECT.md mục 6.1, index, RLS (user chỉ đọc/ghi dữ liệu của mình; `recipes`, `ingredients`, `ingredient_prices` đọc công khai). — *xong, đã chạy thử trên Supabase 29/11*
- [ ] Thêm hàm `match_recipes` do Đăng viết vào migration `002_rag.sql`.
- [ ] Đăng ký SePay, liên kết tài khoản ngân hàng của đội, lấy API key, cấu hình webhook về `https://<app>.vercel.app/api/webhooks/sepay`.
- [x] Bảng giá: kiểm tra `/mnt/project-files/momo-contest/prices/` (thread khác đang thu thập), viết `scripts/seed-prices.ts` nạp vào `ingredient_prices`. — *script xong; `store_prices` đã nạp 3.621 sp; map sang `ingredient_prices` chờ Đăng seed `ingredients`*

**Tối**
- [x] `POST /api/profile`, `GET /api/profile` (validate zod theo `Profile`). — *xong, đã chạy thử trên Supabase 29/11*
- [x] Tài khoản demo + route/nút đăng nhập nhanh cho landing. — *xong, đã chạy thử trên Supabase 29/11*

✅ **Mốc:** Khoa điền onboarding → bản ghi trong `profiles`, chạy trên link Vercel.

## Chủ nhật, 29/11 — Nối AI

**Sáng**
- [x] `POST /api/plan/generate`: lấy profile → gọi `generateWeeklyPlan()` của Đăng → lưu `meal_plans` (status `active`, các plan cũ chuyển `done`) → trả `WeeklyPlan`. `maxDuration` của route đặt 60 giây. — *xong, đã chạy thử trên Supabase 29/11*
- [x] Tạo ghi `wallet_ledger` loại `budget` = ngân sách tuần khi plan được tạo. — *xong, đã chạy thử trên Supabase 29/11*

**Chiều**
- [x] `GET /api/plan/current`, `POST /api/plan/swap`, `GET /api/recipes/[id]?servings=`. — *xong, đã chạy thử trên Supabase 29/11*
- [x] Rate limit đơn giản cho route AI (vd 10 lần/giờ/người) để không cháy quota. — *xong, đã chạy thử trên Supabase 29/11*

**Tối**
- [x] `POST /api/ratings` (lưu rồi gọi `updateTasteProfile()`), `GET /api/taste`. — *xong; lưu đánh giá chờ Đăng seed `recipes` (món mẫu chưa có trong DB)*
- [x] Bắt đầu `POST /api/cart/from-plan`: gom nguyên liệu 21 bữa → cộng dồn theo `ingredient_id` → quy ra số gói theo `pack_qty` → tính giá bằng `ingredient_prices` (chọn siêu thị rẻ nhất nếu không chỉ định). — *xong, đã chạy thử trên Supabase 29/11*

✅ **Mốc:** cùng Khoa + Đăng: nhập 600k → plan 7 ngày có công thức trên link Vercel.

## Thứ 2, 30/11 — Fintech

**Sáng — giỏ hàng + ví**
- [ ] Hoàn thiện `POST /api/cart/from-plan` (dùng `estimateIngredientCost()` của Đăng cho món thiếu giá), trả `Cart`.
- [ ] Màn **Giỏ hàng**: chọn 4 siêu thị (**có logo BHX / WinMart / GO! / Co.op**) để so tổng tiền, danh sách món hàng (tên sản phẩm, số gói, giá, **kèm icon đường dẫn URL mở thẳng trang sản phẩm của siêu thị để kiểm chứng giá thật**), bỏ tick món đã có ở nhà, tổng tiền so với ngân sách. Nút **"Thanh toán"**.
- [ ] `GET /api/wallet` + màn **Ví bữa ăn**: ngân sách tuần, đã chi, còn lại, tổng tiết kiệm, lịch sử giao dịch.

**Chiều — VietQR + SePay**
- [ ] `POST /api/orders`: tạo đơn `pending`, sinh `pay_code` ngắn duy nhất (vd `MB7K2Q`), trả `qr_url` dạng
      `https://qr.sepay.vn/img?acc=<STK>&bank=<MÃ_NH>&amount=<TỔNG>&des=<PAY_CODE>`.
- [ ] Màn **Thanh toán** `/workspace/pay/[orderId]`: ảnh QR, số tiền, nội dung chuyển khoản, đếm ngược 15 phút, poll `GET /api/orders/[id]` mỗi 3 giây → khi `paid` thì hiện màn thành công.
- [ ] `POST /api/webhooks/sepay`:
  - Kiểm tra header `Authorization: Apikey <SEPAY_API_KEY>`, sai thì trả 401.
  - Tìm `pay_code` trong `content`, đối chiếu `transferAmount ≥ total_vnd` và `transferType = 'in'`.
  - **Idempotent:** `sepay_txn_id` unique, webhook gửi lại không ghi 2 lần.
  - Cập nhật `orders.status = 'paid'`, ghi `payments`, ghi `wallet_ledger` loại `spend` (số âm). Trả `{ success: true }`.
- [x] Nút **"Giả lập thanh toán"** cho mọi tài khoản đã đăng nhập (chỉ đơn của chính mình), gọi cùng hàm xác nhận như webhook (dự phòng lúc trình diễn, BGK tự đăng ký vẫn thử trọn luồng).
- [ ] Sau khi `paid`: trạng thái giao hàng giả lập `delivering` → `delivered` (tự chuyển sau 30 giây hoặc nút bấm).

**Tối — sổ tiết kiệm + chạy thử**
- [ ] `POST /api/savings/transfer`: chỉ khi `amount_vnd ≤ remaining_vnd`; ghi `wallet_ledger` (`to_savings`, âm) + `savings_ledger` (dương) trong một transaction. Màn Ví có nút **"Chuyển phần dư vào tiết kiệm"**, bắt buộc người dùng xác nhận.
- [ ] Chạy thử end-to-end với cả đội, sửa lỗi.

✅ **Mốc:** khai báo → plan → giỏ hàng → quét QR → webhook xác nhận → ví cập nhật → tiền dư vào sổ tiết kiệm, không lỗi.

## Thứ 3, 1/12 — Hoàn thiện & nộp

- [ ] **8–12h:** áp GUI cho các màn fintech theo ý tưởng của bạn, nạp dữ liệu demo (1 đơn đã thanh toán, số dư tiết kiệm), kiểm tra webhook trên production. **12h ngừng thêm tính năng.**
- [ ] **12–16h:** PDF hướng dẫn 1 trang A4 (link, tài khoản demo, 5 bước dùng thử, lưu ý thanh toán thử). README (giới thiệu, kiến trúc, cách chạy, biến môi trường không kèm key). Zip mã nguồn (bỏ `node_modules`, `.env*`, `.next`). Đóng góp trang slide fintech + kiến trúc.
- [ ] **16–19h:** hỗ trợ quay video phần thanh toán. Kiểm tra link trên máy khác, mạng 4G, trình duyệt ẩn danh.
- [ ] **20h: nộp bài.** Chụp màn hình xác nhận gửi nhóm.

---

## Phụ thuộc

| Cần | Từ ai | Khi nào | Nếu chưa có |
|---|---|---|---|
| Hàm `match_recipes` (SQL) | Đăng | 28/11 chiều | Để migration 002 sau |
| `generateWeeklyPlan()`, `getRecipe()` | Đăng | 29/11 trưa | Route trả `lib/mocks/plan.json` |
| `updateTasteProfile()`, `getTasteProfile()`, `swapMeal()` | Đăng | 29/11 tối | Lưu rating, bỏ qua cập nhật |
| `estimateIngredientCost()` + mapping giá | Đăng | 30/11 trưa | Tạm dùng giá trung vị theo nhóm |
| Dữ liệu giá 4 siêu thị | Thread thu thập giá | 28–29/11 | Nhập tay ~50 nguyên liệu phổ biến |
| Khung điện thoại + thanh tab + `MoneyText` | Khoa | 28/11 | Làm màn độc lập, ghép sau |

## Bàn giao đi

| Cho ai | Gì | Khi nào |
|---|---|---|
| Cả đội | Repo, Vercel, Supabase, `lib/types.ts` | 28/11 sáng |
| Đăng | Migration bảng recipes/ingredients/prices + pgvector | 28/11 chiều |
| Khoa | `/api/profile` | 28/11 tối |
| Khoa | `/api/plan/*`, `/api/recipes/*`, `/api/ratings`, `/api/taste` | 29/11 chiều–tối |

## Tiêu chí hoàn thành

- Webhook gửi lại 2 lần không tạo 2 giao dịch; sai API key trả 401.
- Số dư ví = tổng `wallet_ledger` của tuần (không lưu số dư rời rạc dễ lệch).
- Không thể chuyển vào tiết kiệm nhiều hơn số còn lại.
- Không key bí mật nào nằm trong repo hay file zip.
- Link Vercel mở được trên mạng khác, trình duyệt ẩn danh, tài khoản demo đăng nhập được.
