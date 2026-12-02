# Savory — Trợ lý bữa ăn & ngân sách tuần bằng AI

> MoMo Contest 2026 · Đề bài *Imagine the Future Workspace (Human Centered. AI Powered)*
> Đội: Khoa (Frontend) · Đăng (AI/RAG) · Dũng (Backend & Fintech)

Savory biến **ngân sách ăn uống mỗi tuần** thành **thực đơn 7 ngày hợp khẩu vị**, **giỏ hàng theo giá siêu thị thật**, **thanh toán qua MoMo** và **phần dư chuyển vào sổ tiết kiệm MoMo**:

1. **Khai báo 60 giây:** số người ăn, bữa nấu trong tuần, khẩu vị, dị ứng, đồ có sẵn, thiết bị bếp, ngân sách.
2. **AI lên thực đơn:** RAG trên kho **364 món** (pgvector) + OpenAI, chặn tuyệt đối món gây dị ứng, giải thích lý do chọn từng món, đổi món một chạm.
3. **Giỏ hàng giá thật:** gộp nguyên liệu cả tuần, trừ đồ có sẵn, quy ra gói bán thật từ **3.621 sản phẩm Co.op Online & GO!**, chọn siêu thị rẻ hơn. Tổng giỏ ở siêu thị rẻ hơn **luôn ≤ ngân sách**; ngân sách thấp hơn mức tối thiểu thì app báo rõ.
4. **Thanh toán qua MoMo:** người dùng duyệt thanh toán trong MoMo, tiền trích từ ví MoMo; Savory lo phần còn lại (đặt hàng, giao hàng). MoMo chưa có sandbox nên bản thử dùng **SePay** (VietQR + webhook) để mô phỏng: mã chuyển khoản riêng cho từng đơn, xác nhận tự động, không ghi trùng.
5. **Sổ tiết kiệm:** phần dư cuối tuần chuyển vào sổ tiết kiệm (sổ cái kép, không giữ tiền). Chấm sao món ăn để AI học khẩu vị cho tuần sau.

## Dùng thử

- **Link:** https://savory-thaitrongdangs-projects.vercel.app
- **Không cần đăng ký:** bấm **"Dùng thử nhanh (tài khoản demo)"**. Tài khoản demo có sẵn thực đơn tuần này (2 người, 14 bữa, giỏ GO! 486.500đ, dư 113.500đ) và 4 tuần lịch sử tiết kiệm.
- **Tài khoản riêng:** đăng ký bằng họ tên + Gmail, hoặc **Tiếp tục với Google**. Mỗi tài khoản có dữ liệu riêng; có "Ghi nhớ đăng nhập".
- **Thanh toán thử:** ở màn thanh toán bấm **"Giả lập thanh toán thành công"**. Nút này đi qua đúng hàm xác nhận mà webhook SePay dùng; mỗi người chỉ xác nhận được đơn của chính mình.
- Trên máy tính, app hiện trong khung điện thoại; mở trên điện thoại để dùng toàn màn hình.

## Kiến trúc

```
Trình duyệt (Next.js 15 App Router, song ngữ VI/EN)
   │  cookie phiên Supabase (cùng domain, không CORS)
   ▼
FE/app/api/**  — route mỏng: zod kiểm tra đầu vào, lỗi { error: { code, message } } tiếng Việt
   ├── FE/lib/ai/**        RAG pgvector + OpenAI (Structured Output) + bộ chặn ngân sách + học khẩu vị
   ├── FE/lib/payments/**  ghép giá siêu thị, giỏ hàng, đơn VietQR, xác nhận thanh toán
   └── FE/lib/wallet/**    sổ cái ví & sổ tiết kiệm
   ▼
Supabase: Postgres + pgvector + Auth (email, Google) + Row-Level Security
   ├── hàm SQL security definer, chạy trong 1 transaction có khoá:
   │   activate_plan · confirm_order_payment · transfer_to_savings
   └── 14 bảng: profiles, recipes, ingredients, recipe_ingredients, ingredient_prices, store_prices,
       meal_plans, ratings, taste_profiles, orders, payments, wallet_ledger, savings_ledger, api_usage
Bên ngoài: OpenAI (LLM + text-embedding-3-small) · SePay (VietQR + webhook "Có tiền vào", xác thực API Key)
```

Nguyên tắc tài chính: **số dư luôn tính từ sổ cái**, không lưu số dư rời. Thanh toán idempotent theo mã giao dịch SePay (webhook gửi lại không ghi hai lần). Trả thiếu thì đơn giữ trạng thái chờ, trả bù đủ thì xác nhận. Server tự tính lại tổng tiền, không tin số tiền từ trình duyệt.

## Chạy trên máy

Yêu cầu: Node.js 20+, một project Supabase.

```powershell
cd FE
npm install
Copy-Item .env.example .env.local   # điền giá trị thật, KHÔNG commit file này
npm run dev                          # http://localhost:3000
```

### Biến môi trường (`FE/.env.example`)

| Biến | Dùng cho |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kết nối Supabase (phía trình duyệt, chịu RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Chỉ phía server: tạo tài khoản, xác nhận thanh toán |
| `OPENAI_API_KEY` | Lên thực đơn & embedding. Thiếu thì planner dùng bộ chọn món cố định |
| `SEPAY_API_KEY` | Xác thực webhook (`Authorization: Apikey …`) |
| `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE` | Số tài khoản nhận và mã ngân hàng (`short_name` theo qr.sepay.vn/banks.json) để tạo ảnh VietQR |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | Tài khoản "Dùng thử nhanh" (mật khẩu chỉ ở server) |
| `NEXT_PUBLIC_USE_API` | `true` để app dùng API thật |
| `NEXT_PUBLIC_APP_URL` | (Tuỳ chọn) link app cho mã QR "mở trên điện thoại"; để trống thì dùng domain hiện tại |

### Cơ sở dữ liệu

Chạy lần lượt các file trong `supabase/migrations/` bằng SQL Editor của Supabase:

1. `001_init.sql` — bảng, RLS, `activate_plan`
2. `002_store_prices.sql` — 3.621 giá Co.op Online & GO!
3. `003_ai_rag.sql` — RAG: hàm tìm món theo vector, khẩu vị song ngữ
4. `004_wallet_savings.sql` — `transfer_to_savings`
5. `005_order_payment.sql` — `confirm_order_payment`

Sau đó (trong `FE/`):

```powershell
npm run seed:recipes   # nạp kho món + embedding (cần OPENAI_API_KEY)
npm run seed:demo      # tạo / nạp lại tài khoản demo
```

`npm run seed:demo -- --keep-plan` dọn đơn, sổ cái, chấm sao thử nghiệm nhưng giữ nguyên thực đơn tuần này (số liệu demo không đổi).

### Kiểm tra

```powershell
npm run test:ai        # 19 bài test AI: dị ứng, RAG, giá, gộp giỏ hàng khớp từng đồng với giỏ thật
npm run bench:budget   # đo bộ chặn ngân sách trên nhiều mức ngân sách (offline)
npm run build
```

### Webhook SePay

my.sepay.vn → Webhooks → sự kiện **Có tiền vào**, URL `https://<domain>/api/webhooks/sepay`, định dạng JSON, Bảo mật **API Key** = giá trị `SEPAY_API_KEY`. Nội dung chuyển khoản phải chứa mã đơn dạng `SV` + 6 ký tự.

### Đóng gói mã nguồn để nộp

Chạy ở thư mục gốc repo, sau khi đã merge bản cuối vào `main`. `git archive` chỉ lấy file đã commit, nên tự loại `.env.local`, `node_modules`, `.next`:

```powershell
git checkout main; git pull
git archive --format=zip --prefix=Savory/ -o ..\Savory-source.zip HEAD
```

## API

| Route | Việc |
|---|---|
| `POST auth/register` · `auth/login` · `auth/logout` · `GET auth/me` · `POST auth/demo` | Tài khoản (Supabase Auth, ghi nhớ đăng nhập) · `GET /auth/callback` cho Google |
| `GET/POST profile` | Hồ sơ ăn uống |
| `POST plan/generate` · `GET plan/current` · `POST plan/swap` | Lên thực đơn, đổi món (giới hạn lượt gọi AI) |
| `GET recipes/[id]` · `POST ratings` · `GET taste` | Công thức theo khẩu phần, chấm sao, hồ sơ khẩu vị |
| `POST cart/from-plan` | Giỏ hàng giá thật cho Co.op / GO! |
| `POST orders` · `GET orders/[id]` · `POST orders/[id]/simulate-payment` | Đơn VietQR, trạng thái giao hàng, giả lập thanh toán |
| `POST webhooks/sepay` | Xác nhận thanh toán từ SePay |
| `GET wallet` · `POST savings/transfer` | Ví tuần & chuyển tiền dư vào sổ tiết kiệm |

Kiểu dữ liệu dùng chung: `FE/lib/api/contracts.ts`.

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `FE/app/workspace/**`, `FE/screens`, `FE/components`, `FE/state`, `FE/workspace` | Giao diện app & demo 8 bước |
| `FE/app/api/**`, `FE/lib/payments`, `FE/lib/wallet`, `FE/lib/supabase` | Backend & fintech |
| `FE/lib/ai/**` (điểm nối duy nhất: `FE/app/api/_lib/ai.ts`) | AI: RAG, planner, giá, khẩu vị |
| `FE/scripts/**`, `FE/tests/ai/**` | Nạp dữ liệu, đo lường, kiểm thử |
| `supabase/migrations/**` | Lược đồ CSDL & hàm SQL |
| `docs/` | Tài liệu đội, nguồn dữ liệu giá (`docs/prices/coverage.md`) |

## Dữ liệu & bảo mật

- Giá siêu thị lấy từ dữ liệu công khai của Co.op Online và GO!, tuân thủ robots.txt (chi tiết ở `docs/prices/coverage.md`).
- Không commit `.env`, `.env.local` hay bất kỳ key nào. Key chỉ đặt ở `.env.local` và Vercel.
- RLS trên mọi bảng người dùng; service role chỉ dùng ở server. Webhook so khoá bằng so sánh thời gian hằng.
- Savory **không giữ tiền** và không tự rút tiền của người dùng: thanh toán do người dùng duyệt trong MoMo, phần dư được chuyển về sổ tiết kiệm MoMo của chính họ. SePay chỉ là sandbox mô phỏng MoMo trong bản thử.
