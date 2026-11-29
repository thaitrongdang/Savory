# Savory — Trợ lý bữa ăn AI

Khai báo khẩu vị + ngân sách tuần → AI lên plan 7 ngày kèm công thức → giỏ hàng giá thật (Co.op, GO!) → thanh toán VietQR (SePay) → tiền dư vào sổ tiết kiệm.

Tài liệu đội: `docs/tasks/PROJECT.md` (contract mục 6), `docs/tasks/DESIGN.md`, `docs/CLAUDE-CODE-BRIEF.md`.

## Chạy local (Root — Backend + Supabase)

```powershell
npm install
Copy-Item .env.example .env.local   # rồi điền key (không commit file này)
npm run dev
```

## Chạy & Deploy Frontend (`FE/`)

Thư mục `FE/` chứa ứng dụng Frontend đầy đủ của Savory (Landing Page responsive mobile, Auto Demo 8 bước, Mobile Webapp song ngữ `VI | EN`, tài khoản & sổ tiết kiệm):

```powershell
cd FE
npm install
npm run dev
```

Khi deploy lên **Vercel** để test trực tiếp trên điện thoại: chọn **Root Directory = `FE`**, Framework **Next.js**.

## Cơ sở dữ liệu (Supabase)

Chạy lần lượt các file trong `supabase/migrations/` (SQL Editor của Supabase, hoặc `npx supabase db push` sau khi `npx supabase link`):

1. `001_init.sql` — bảng, RLS, hàm `activate_plan`
2. `002_store_prices.sql` — bảng giá thô 3.621 sản phẩm Co.op + GO!

Sau khi Đăng seed `ingredients`:

```powershell
npx tsx --env-file=.env.local scripts/seed-prices.ts --dry-run
npx tsx --env-file=.env.local scripts/seed-prices.ts
npx tsx --env-file=.env.local scripts/seed-demo.ts
```

## Cấu trúc

| Thư mục | Chủ |
|---|---|
| `FE/` (Landing, Auto Demo 8 bước, Mobile Webapp song ngữ `VI \| EN`, API client) | Khoa |
| `app/api/**` (route mỏng, zod, lỗi `{ error: { code, message } }`) | Dũng |
| `app/api/_lib/ai.ts` — điểm nối duy nhất tới `lib/ai` (hiện dùng `ai-fallback.ts`) | Dũng ↔ Đăng |
| `lib/payments/**` (giá, giỏ hàng, SePay), `lib/wallet/**`, `lib/supabase/**`, `supabase/migrations/**` | Dũng |
| `lib/ai/**` | Đăng |
| `lib/types.ts` | chung — sửa phải báo nhóm |

## Biến môi trường

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `SEPAY_API_KEY`, `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE`, `DEMO_EMAIL`, `DEMO_PASSWORD`. Xem `.env.example` và `FE/.env.example`.
