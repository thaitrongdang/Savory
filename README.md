# Savory — Trợ lý bữa ăn AI & Kiểm soát ngân sách tuần

> Dự án dự thi **MoMo Tech Contest 2026** (*Imagine the Future Workspace — Human Centered. AI Powered*)

## Cấu trúc thư mục

```text
savory-web/
├─ FE/      # Next.js 15 (App Router + TypeScript + Tailwind v4) — Landing, Demo 8 bước, Webapp Mobile & API routes
└─ BE/      # Supabase SQL migrations, script nạp dữ liệu giá siêu thị & dịch vụ RAG AI (pgvector + OpenAI)
```

## Chạy nhanh Frontend (`FE/`)

```bash
cd FE
npm install
npm run dev
```

Mở `http://localhost:3000`.

## Deploy lên Vercel để test trên điện thoại

1. Push thư mục này lên GitHub.
2. Vào [Vercel](https://vercel.com) → **Add New Project** → chọn repo GitHub.
3. Trong mục **Root Directory**, chọn **`FE`**.
4. Nhấn **Deploy** (không cần cấu hình thêm biến môi trường để chạy thử bản FE + mock API; khi nối Supabase / OpenAI / SePay thì thêm các biến trong `FE/.env.example`).
