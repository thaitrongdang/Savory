# Savory — Trợ lý bữa ăn AI

Khai báo khẩu vị + ngân sách tuần → AI lên plan 7 ngày kèm công thức → giỏ hàng giá thật (Co.op, GO!) → thanh toán VietQR (SePay) → tiền dư vào sổ tiết kiệm.

Tài liệu đội: `docs/tasks/PROJECT.md` (contract mục 6), `docs/tasks/DESIGN.md`, `docs/CLAUDE-CODE-BRIEF.md`.

## Một app duy nhất: `FE/`

Frontend (landing, demo 8 bước, webapp song ngữ) **và** API (`FE/app/api/**`, Supabase) nằm chung một app Next.js trong `FE/`. Một domain nên cookie đăng nhập Supabase dùng thẳng, không cần CORS.

```powershell
cd FE
npm install
Copy-Item .env.example .env.local   # rồi điền key (không commit file này)
npm run dev
```

**Deploy Vercel:** Root Directory = `FE`, Framework Next.js. Đặt biến môi trường như `FE/.env.example`.

## Cơ sở dữ liệu (Supabase)

Migration ở `supabase/migrations/` (thư mục gốc repo):

1. `001_init.sql` — bảng, RLS, hàm `activate_plan`
2. `002_store_prices.sql` — bảng giá thô 3.621 sản phẩm Co.op + GO!

Project `savory` đã chạy cả hai (chạy tay qua SQL Editor). Nếu dùng Supabase CLI sau này, chạy trước:
`npx supabase migration repair --status applied 001 002 --remote`.

Script (chạy trong `FE/`):

```powershell
npx tsx --env-file=.env.local scripts/seed-demo.ts                 # tài khoản demo
npx tsx --env-file=.env.local scripts/seed-prices.ts --dry-run     # sau khi Đăng seed ingredients
```

## Cấu trúc

| Thư mục | Chủ |
|---|---|
| `FE/app/(landing)`, `FE/app/workspace/**`, `FE/screens`, `FE/components`, `FE/state` | Khoa (màn cart/pay/wallet: Dũng) |
| `FE/app/api/**` (route mỏng, zod, lỗi `{ error: { code, message } }`) | Dũng |
| `FE/app/api/_lib/ai.ts` — điểm nối duy nhất tới `FE/lib/ai` | Dũng ↔ Đăng |
| `FE/lib/payments/**`, `FE/lib/supabase/**`, `FE/scripts/seed-*.ts`, `supabase/migrations/**` | Dũng |
| `FE/lib/ai/**` (hiện là bản dự phòng dùng 12 món mẫu) | Đăng |
| `FE/lib/api/contracts.ts` (contract mục 6), `FE/lib/contract.ts` (phần riêng backend) | chung — sửa phải báo nhóm |

## Trạng thái API

| Route | Trạng thái |
|---|---|
| `auth/demo`, `profile`, `plan/generate`, `plan/current`, `plan/swap`, `recipes/[id]`, `ratings`, `taste`, `cart/from-plan` | Thật (Supabase) |
| `orders`, `orders/[id]`, `wallet`, `savings/transfer`, `webhooks/sepay` | Mock trong bộ nhớ — thay bằng bản thật ngày 30/11 |

## Biến môi trường

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `SEPAY_API_KEY`, `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE`, `DEMO_EMAIL`, `DEMO_PASSWORD`, `NEXT_PUBLIC_USE_API`. Xem `FE/.env.example`.
