# Savory — Trợ lý bữa ăn & ngân sách tuần bằng AI

> **MoMo Tech Contest 2026** · Đề bài *Imagine the Future Workspace (Human Centered. AI Powered)*
> **Đội Stairium:** Vi Tuấn Khoa (UI/UX & Frontend) · Nguyễn Quang Dũng (Backend, DevOps & Fintech) · Thái Trọng Đăng (AI Engineer)

Savory biến **ngân sách ăn uống mỗi tuần** thành **thực đơn 7 ngày hợp khẩu vị**, **giỏ hàng theo giá siêu thị thật**, **thanh toán qua MoMo** và **phần dư chuyển vào sổ tiết kiệm MoMo** (hỗ trợ song ngữ **VI / EN**):

1. **Khai báo 5 bước (60 giây) & Xác nhận hồ sơ:** số người ăn, chọn ngày & bữa nấu tự do (tối đa 7 ngày trong 2 tuần tới), 9 chế độ ăn & 11 phân vùng ẩm thực, dị ứng/không thích (có autocomplete và hiểu cả tự nhập tự do), đồ có sẵn, thiết bị bếp, ngân sách tuần — kèm hộp xác nhận hồ sơ trước khi lên thực đơn, tutorial hướng dẫn tại chỗ và nút `(i)` xem lại.
2. **Savory AI lên thực đơn (live):** RAG trên kho công thức chuẩn hóa (`pgvector`, 1536 chiều) + OpenAI Structured Output, hiển thị tiến độ AI thời gian thực, chặn tuyệt đối món gây dị ứng (bộ biên dịch 2 lớp), chống lặp món 3 tầng, giải thích lý do chọn từng món song ngữ, đổi món một chạm giữ đúng ngân sách và **Lịch tháng** theo dõi dinh dưỡng.
3. **Giỏ hàng giá thật:** gộp nguyên liệu cả tuần, trừ đồ có sẵn, quy ra gói bán thật từ **3.621 sản phẩm Co.op Online & GO!**, tự chọn siêu thị rẻ hơn. Tổng giỏ ở siêu thị rẻ hơn **luôn ≤ ngân sách** (sai số `0đ` giữa thực đơn và giỏ hàng); ngân sách thấp hơn mức tối thiểu thì app báo rõ.
4. **Thanh toán qua MoMo:** người dùng duyệt thanh toán trong MoMo, tiền trích từ ví MoMo; Savory lo phần còn lại (đặt hàng, giao hàng). Vì MoMo chưa có sandbox công khai nên bản thử dùng **SePay** (VietQR + webhook) để mô phỏng: mã chuyển khoản riêng cho từng đơn (`SV` + 6 ký tự, hết hạn sau 15 phút), xác nhận tự động, idempotent không ghi trùng.
5. **Ví bữa ăn & Sổ tiết kiệm MoMo:** theo dõi *Ngân sách – Đã chi – Còn dư* theo sổ cái kép, đặt **mục tiêu tiết kiệm**, chuyển phần dư cuối tuần về sổ tiết kiệm MoMo của chính người dùng. Chấm sao món ăn (phân loại ý định kép: góp ý nêm nếm vs không thích món) để AI học khẩu vị cho tuần sau.

---

## Định hướng Đề bài & Phạm vi Người dùng

### 1. Gắn kết đề bài *Imagine the Future Workspace (Human Centered. AI Powered)*

Savory trả lời trực diện cả 4 trụ cột của đề bài bằng một **sản phẩm hoàn chỉnh dùng được ngay hôm nay**:

- **Thay đổi cách con người mua sắm, thanh toán & quản lý tài chính:** Biến khoản chi tiêu thiết yếu lặp lại mỗi tuần (ăn uống — thường chiếm 30–40% chi tiêu sinh hoạt) từ cảm tính sang quản trị chủ động bằng AI. Người dùng chỉ cần chốt ngân sách tuần, Savory AI tự gộp nguyên liệu theo quy cách đóng gói thật tại siêu thị (**Co.op Online & GO!**), người dùng duyệt thanh toán qua **MoMo** và tự động biến phần tiền dư sau khi đi chợ thành khoản tích lũy trong **sổ tiết kiệm MoMo**.
- **Lấy con người làm trung tâm & Tự bảo vệ mình trên không gian số (*Human Centered*):**
  - *Bảo vệ sức khỏe:* Bộ biên dịch dị ứng 2 lớp chặn tuyệt đối thành phần gây dị ứng/không thích (kể cả khi người dùng tự nhập tự do hay dị ứng ẩn trong nước chấm/gia vị).
  - *Bảo vệ tài chính & quyền kiểm soát:* **Savory không giữ tiền và không tự rút tiền** — mọi giao dịch do người dùng tự duyệt trong MoMo, server tự tính giá từ dữ liệu siêu thị thật, chống ghi trùng idempotent, và luôn hiển thị hộp xác nhận hồ sơ minh bạch trước khi AI hành động.
- **Thay đổi cách đội ngũ Fintech xây dựng & vận hành sản phẩm:** Ứng dụng AI sâu vào cả quy trình kỹ thuật (thu thập & hậu kiểm 362+ công thức chuẩn hóa, Semantic RAG trên `pgvector`, tối ưu ngân sách bậc thang `Pack-Elimination` sai số `0đ`, kiểm thử tự động 19 test cases), giúp đội ngũ tinh gọn 3 thành viên biến ý tưởng thành hệ thống chạy thực tế (live) ngay hôm nay.

### 2. Phạm vi & Đối tượng người dùng (Target Users)

Savory tập trung giải quyết bài toán cho **người dùng cá nhân & hộ gia đình (B2C)** tại đô thị Việt Nam, đồng thời tạo cầu nối mở rộng tới hệ sinh thái bán lẻ & Fintech:

- **Người đi làm bận rộn & Sinh viên sống một mình / ở ghép (1–2 người):** ít thời gian nghĩ món, thiết bị bếp tối giản (nồi cơm điện, chảo chống dính, nồi chiên không dầu), cần kiểm soát chặt ngân sách tuần nhưng vẫn ăn đa dạng, đủ chất và không lãng phí đồ thừa.
- **Gia đình trẻ (2–4 người, có trẻ nhỏ hoặc thành viên ăn kiêng/dị ứng):** cần tính khẩu phần linh hoạt (người lớn + trẻ em), đáp ứng 9 chế độ ăn (Eat Clean, Giàu đạm, Ăn chay/Thuần chay, Keto, Low-Carb, Địa Trung Hải, Ít đường), chặn tuyệt đối dị ứng và gom giỏ đi chợ siêu thị trong một lần đặt.
- **Giá trị mở rộng cho đối tác hệ sinh thái (B2B2C lộ trình tích hợp MoMo):** Chuỗi siêu thị (**Co.op Online, GO!**) gia tăng đơn giỏ hàng tuần ổn định; hệ sinh thái **MoMo** tăng tần suất thanh toán nhu yếu phẩm hằng tuần và nuôi dưỡng thói quen gửi tiết kiệm định kỳ.

---

## Dùng thử trực tuyến

Tài liệu hướng dẫn ngắn gọn 1 trang A4 (kèm mã QR):
- **Bản tiếng Việt:** [`docs/savory-huong-dan-dung-thu-A4-v4.pdf`](docs/savory-huong-dan-dung-thu-A4-v4.pdf)
- **English Version:** [`docs/savory-quick-start-guide-A4-EN-v4.pdf`](docs/savory-quick-start-guide-A4-EN-v4.pdf)

### 1. Ứng dụng Savory (App chính thức)

- **Link App:** https://savory-kappa.vercel.app/
- **Giao diện đa thiết bị:** mở trên điện thoại sẽ hiển thị toàn màn hình chuẩn mobile app; mở trên máy tính/laptop sẽ hiển thị trong khung điện thoại kèm **thẻ mã QR bên trái** để quét chuyển sang điện thoại bất cứ lúc nào (có nút chuyển đổi **VI / EN** tức thì).
- **Dùng thử nhanh (không cần đăng ký):** bấm **"Dùng thử nhanh (tài khoản demo)"**. Phiên demo chạy **độc lập (stateless)**, bắt đầu sạch từ bước khai báo 5 bước và gọi **Savory AI trực tiếp (live)** theo chế độ ephemeral (không ghi đè dữ liệu DB giữa các giám khảo).
- **Tài khoản riêng:** chọn tab **Đăng ký** (Họ tên + Gmail + mật khẩu) hoặc **Tiếp tục với Google**. Mỗi tài khoản lưu dữ liệu riêng trên Supabase (thực đơn, lịch tháng, chấm sao, khẩu vị AI, đơn hàng, sổ tiết kiệm); hỗ trợ *"Ghi nhớ đăng nhập"*.
- **Thanh toán thử (không mất tiền):** ở màn VietQR bấm **"Giả lập thanh toán thành công"**. Nút này đi qua đúng hàm SQL xác nhận idempotent mà webhook SePay dùng; mỗi người chỉ xác nhận được đơn của chính mình.

### 2. Trang giới thiệu & Demo nhanh trên Laptop (Landing Page)

- **Link Landing Page:** https://savory-landing-page.vercel.app/
- **Xem tổng quan sản phẩm (VI / EN):** khi mở trang có màn intro ngắn (bấm **"Bỏ qua →"** góc phải dưới để vào ngay). Cuộn xuống xem *Vấn đề & insight*, **Phim ra mắt 3 phút** (có nút nhảy theo chương), *Thực đơn mẫu 14 bữa*, *Cách hoạt động 4 bước tương tác*, *Lõi Savory AI*, **Thanh trượt ước tính tiết kiệm** theo ngân sách tuần và *Lộ trình 2027–2028+ tích hợp MoMo*.
- **Demo ngay trên laptop:** bấm **"Xem Demo"** hoặc **"Xem Demo tự chạy (8 bước)"** để xem toàn bộ hành trình AI & Fintech tự chạy trong khung điện thoại trên laptop (hỗ trợ *Tạm dừng*, chọn từng bước 1–8 và bấm *"Tự thử"*); hoặc bấm **"Mở app Savory"** / **"Bắt đầu xài app"** để dùng trực tiếp.
- **Chuyển sang điện thoại bằng mã QR:** quét mã QR trong tài liệu hướng dẫn A4 hoặc trên thẻ QR bên trái khi mở App trên máy tính để chuyển thẳng sang `https://savory-kappa.vercel.app/` toàn màn hình trên điện thoại.

---

## Kiến trúc

```
Trình duyệt (Next.js 15 App Router, song ngữ VI/EN)
   │  cookie phiên Supabase (cùng domain, không CORS)
   ▼
FE/app/api/**  — route mỏng: zod v4 kiểm tra đầu vào, lỗi { error: { code, message } } tiếng Việt
   ├── FE/lib/ai/**        biên dịch dị ứng 2 lớp + RAG pgvector + OpenAI (Structured Output)
   │                       + chống lặp 3 tầng & Pack-Elimination (0đ sai số) + học khẩu vị Rocchio
   ├── FE/lib/payments/**  ghép giá siêu thị Co.op/GO!, giỏ hàng, đơn VietQR, xác nhận thanh toán
   └── FE/lib/wallet/**    sổ cái ví tuần & sổ tiết kiệm
   ▼
Supabase: Postgres + pgvector (HNSW) + Auth (email, Google) + Row-Level Security
   ├── hàm SQL security definer, chạy trong 1 transaction có khoá (pg_advisory_xact_lock / FOR UPDATE):
   │   activate_plan · confirm_order_payment · transfer_to_savings · match_recipes
   └── 14 bảng: profiles, recipes, ingredients, recipe_ingredients, ingredient_prices, store_prices,
       meal_plans, ratings, taste_profiles, orders, payments, wallet_ledger, savings_ledger, api_usage
Bên ngoài: OpenAI (gpt-4o-mini + text-embedding-3-small) · SePay (VietQR + webhook "Có tiền vào", xác thực API Key)
```

Nguyên tắc tài chính: **số dư luôn tính từ sổ cái**, không lưu số dư rời. Thanh toán idempotent theo mã giao dịch SePay (`sepay_txn_id` unique — webhook gửi lại không ghi hai lần). Trả thiếu thì đơn giữ trạng thái chờ, trả bù đủ thì xác nhận. Server tự tính lại tổng tiền, không tin số tiền từ trình duyệt.

---

## Công nghệ, Thư viện mã nguồn mở, Công cụ AI & Tài sản dữ liệu

### Thư viện mã nguồn mở & nền tảng sử dụng
- **Frontend & Full-stack Framework:** `next` (15), `react` & `react-dom` (19), `typescript` (5.7), `tailwindcss` (4), `@tailwindcss/postcss`
- **UI & Tiện ích:** `lucide-react` (biểu tượng), `clsx`, `tailwind-merge`
- **Xác thực, CSDL & Vector Search:** `@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL + extension `pgvector`, `pg_trgm`, `unaccent`
- **Validation & SDK:** `zod` (v4, kiểm định đầu vào & đầu ra AI), `openai` (Node SDK), `tsx` (chạy script & kiểm thử)
- **Hạ tầng triển khai & Thanh toán:** Vercel (Hosting & Serverless), SePay (sandbox VietQR & Webhook mô phỏng luồng thanh toán MoMo)

### Công cụ AI đã tích hợp
- **OpenAI Chat Completions (`gpt-4o-mini` Structured Output):** lập thực đơn tuần xoay vòng nguồn đạm theo ràng buộc khẩu vị/thiết bị/ngân sách, biên dịch cụm từ dị ứng/không thích tự nhập (`dietary-compiler.ts`), giải thích lý do chọn món song ngữ và tổng hợp hồ sơ khẩu vị theo phản hồi sao.
- **OpenAI Embeddings (`text-embedding-3-small`, 1536 chiều) + `pgvector` (HNSW):** truy vấn ngữ nghĩa Semantic RAG kết hợp lọc cứng phân cấp theo vùng miền/chế độ ăn/dị ứng, thuật toán tối ưu ngân sách bậc thang `Pack-Elimination` và vector trọng tâm khẩu vị **Rocchio Positive Centroid**.

### Tài sản & dữ liệu có sẵn
- **Kho công thức chuẩn hóa:** **362+ công thức** tự nhiên phủ kín **11 phân vùng ẩm thực** (`Miền Bắc`, `Miền Trung`, `Miền Nam`, `Hàn Quốc`, `Nhật Bản`, `Thái Lan`, `Trung Hoa`, `Mì Ý`, `Áp chảo`, `Salad`, `Sandwich`) và **9 chế độ ăn**, chuẩn hóa định lượng (`g / ml / cái`), dinh dưỡng (macros), thiết bị nấu, dị ứng và vector embedding 1536 chiều.
- **Bảng giá siêu thị thật:** **3.621 sản phẩm** nguyên liệu thu thập từ dữ liệu công khai của **Co.op Online** (1.310 sản phẩm) và **GO!** (2.311 sản phẩm), tuân thủ `robots.txt` (chi tiết quy trình & độ phủ xem tại [`docs/prices/coverage.md`](docs/prices/coverage.md)).

---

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
| `SUPABASE_SERVICE_ROLE_KEY` | Chỉ phía server: tạo tài khoản, xác nhận thanh toán, ghi sổ cái |
| `OPENAI_API_KEY` | Lên thực đơn, biên dịch dị ứng tự nhập & embedding. Thiếu thì planner dùng bộ chọn món tất định |
| `SEPAY_API_KEY` | Xác thực webhook (`Authorization: Apikey …`) |
| `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE` | Số tài khoản nhận và mã ngân hàng (`short_name` theo qr.sepay.vn/banks.json) để tạo ảnh VietQR |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | Tài khoản "Dùng thử nhanh" (mật khẩu chỉ ở server) |
| `NEXT_PUBLIC_USE_API` | `true` để app dùng API thật |
| `NEXT_PUBLIC_APP_URL` | (Tuỳ chọn) link app cho mã QR "mở trên điện thoại"; để trống thì dùng domain hiện tại |

### Cơ sở dữ liệu

Chạy lần lượt các file trong `supabase/migrations/` bằng SQL Editor của Supabase:

1. `001_init.sql` — 14 bảng, chỉ mục HNSW/GIN, RLS, `activate_plan`
2. `002_store_prices.sql` — 3.621 giá Co.op Online & GO!
3. `003_ai_rag.sql` — RAG: hàm `match_recipes` (`hnsw.ef_search = 400`), cột song ngữ
4. `004_wallet_savings.sql` — `transfer_to_savings` (bút toán kép có khoá `pg_advisory_xact_lock`)
5. `005_order_payment.sql` — `confirm_order_payment` (idempotent + `SELECT FOR UPDATE`)

Sau đó (trong `FE/`):

```powershell
npm run seed:recipes                        # nạp kho món + embedding 1536 chiều (cần OPENAI_API_KEY)
npx tsx --env-file=.env.local scripts/seed-prices.ts   # ghép giá Co.op & GO! vào ingredient_prices
npm run seed:demo                           # tạo / nạp lại tài khoản demo
```

`npm run seed:demo -- --keep-plan` dọn đơn, sổ cái, chấm sao thử nghiệm nhưng giữ nguyên thực đơn tuần này.

### Kiểm tra

```powershell
npm run test:ai        # 19 bài test AI: dị ứng 2 lớp, RAG vùng miền, phản hồi sao kép, giá & gộp giỏ 0đ sai số
npm run bench:budget   # đo bộ chặn ngân sách trên nhiều mức ngân sách (offline)
npm run build          # kiểm tra TypeScript, lint & production build toàn bộ route
```

### Webhook SePay

my.sepay.vn → Webhooks → sự kiện **Có tiền vào**, URL `https://<domain>/api/webhooks/sepay`, định dạng JSON, Bảo mật **API Key** = giá trị `SEPAY_API_KEY`. Nội dung chuyển khoản phải chứa mã đơn dạng `SV` + 6 ký tự.

### Đóng gói mã nguồn để nộp

Chạy ở thư mục gốc repo, sau khi đã merge bản cuối vào `main`. `git archive` chỉ lấy file đã commit, nên tự loại `.env.local`, `node_modules`, `.next`:

```powershell
git checkout main; git pull
git archive --format=zip --prefix=Savory/ -o ..\Savory-source.zip HEAD
```

---

## API

| Route | Việc |
|---|---|
| `POST auth/register` · `auth/login` · `auth/logout` · `GET auth/me` · `POST auth/demo` | Tài khoản (Supabase Auth, ghi nhớ đăng nhập) · `GET /auth/callback` cho Google |
| `GET/POST profile` | Hồ sơ ăn uống & kích hoạt biên dịch dị ứng tự nhập |
| `POST plan/generate` · `GET plan/current` · `POST plan/swap` | Lên thực đơn (stream tiến độ & chế độ ephemeral cho demo), đổi món (giới hạn lượt gọi AI) |
| `GET recipes/[id]` · `POST ratings` · `GET taste` | Công thức theo khẩu phần, chấm sao (phản hồi kép), hồ sơ khẩu vị & `ratings_map` |
| `POST cart/from-plan` | Giỏ hàng giá thật cho Co.op / GO! |
| `POST orders` · `GET orders/[id]` · `POST orders/[id]/simulate-payment` | Đơn VietQR, trạng thái giao hàng, giả lập thanh toán |
| `POST webhooks/sepay` | Xác nhận thanh toán từ SePay |
| `GET wallet` · `POST savings/transfer` | Ví tuần & chuyển tiền dư vào sổ tiết kiệm |

Kiểu dữ liệu dùng chung: `FE/lib/api/contracts.ts`.

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `FE/app/workspace/**`, `FE/screens`, `FE/components`, `FE/state`, `FE/workspace` | Giao diện app, hộp xác nhận hồ sơ, lịch tháng, tutorial & demo 8 bước |
| `FE/app/api/**`, `FE/lib/payments`, `FE/lib/wallet`, `FE/lib/supabase` | Backend & fintech |
| `FE/lib/ai/**` (điểm nối duy nhất: `FE/app/api/_lib/ai.ts`) | AI: biên dịch dị ứng 2 lớp, RAG, planner, tối ưu giá, học khẩu vị |
| `FE/scripts/**`, `FE/tests/ai/**` | Thu thập/nạp công thức, khớp giá, đo lường ngân sách, kiểm thử |
| `supabase/migrations/**` | Lược đồ CSDL, chỉ mục vector & hàm SQL giao dịch |
| `docs/` | Tài liệu đội, hướng dẫn A4 VI/EN (`docs/savory-*-A4-*.pdf`), Canva pack & độ phủ giá (`docs/prices/coverage.md`) |
| `video-launch/` | Source dựng phim ra mắt Savory 3 phút ("AI is the core") |

## Dữ liệu & bảo mật

- Giá siêu thị lấy từ dữ liệu công khai của Co.op Online và GO!, tuân thủ `robots.txt` (chi tiết ở [`docs/prices/coverage.md`](docs/prices/coverage.md)).
- Không commit `.env`, `.env.local` hay bất kỳ key nào. Key chỉ đặt ở `.env.local` và Vercel.
- RLS trên mọi bảng người dùng; service role chỉ dùng ở server. Webhook so khoá bằng so sánh thời gian hằng (`crypto.timingSafeEqual`).
- Savory **không giữ tiền** và không tự rút tiền của người dùng: thanh toán do người dùng duyệt trong MoMo, phần dư được chuyển về sổ tiết kiệm MoMo của chính họ. SePay chỉ là sandbox mô phỏng MoMo trong bản thử.
