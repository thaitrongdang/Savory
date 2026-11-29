# Savory — Trợ lý bữa ăn AI (Tổng dự án)

> MoMo contest 2026 · Đề: *Imagine the Future Workspace (Human Centered. AI Powered)*
> Tên sản phẩm: **Savory** · Chủ đề: **Trợ lý AI** · Hạn nộp: **22h00 thứ Ba 1/12/2026** · Kế hoạch nộp: **20h00** (giữ 2 tiếng dự phòng)

Tài liệu gốc:
- Đặc tả sản phẩm: https://claude.ai/artifact/QeasZRBZwBYxd9U52c4a4p
- Roadmap / kiến trúc: https://claude.ai/artifact/LUizLSzaJ2zKcrSELULSxr
- File Word: `/mnt/project-files/momo-contest/Dac-ta-Roadmap-Kien-truc_Tro-ly-bua-an-AI.docx` (roadmap trong file là bản 6 tuần cũ, **file này thay thế phần roadmap**)
- Bảng giá nguyên liệu (đang thu thập từ Bách Hoá Xanh, WinMart, GO!, Co.op Online): `/mnt/project-files/momo-contest/prices/`

File việc riêng: [Khoa](./khoa-frontend.md) · [Đăng](./dang-ai.md) · [Dũng](./dung-frontend-fintech.md)

---

## 1. Sản phẩm trong một câu

Người dùng khai báo khẩu vị, dị ứng, thiết bị bếp và **ngân sách tuần** → AI lên **plan 7 ngày** kèm công thức (macros, đổi khẩu phần) → tạo **giỏ hàng có giá thật** từ siêu thị → **thanh toán VietQR** → tiền dư cuối tuần chuyển vào **sổ tiết kiệm**. Chấm sao món ăn để AI hiểu khẩu vị và plan tuần sau tốt hơn.

AI là lõi giá trị: RAG trên kho công thức + LLM lập plan vừa ngân sách + hồ sơ khẩu vị học từ đánh giá.

## 2. Đã chốt

| Hạng mục | Quyết định |
|---|---|
| Frontend + API | Next.js (App Router, TypeScript) trên Vercel |
| DB | Supabase Postgres + pgvector, Supabase Auth |
| AI | OpenAI: chat model cho plan (JSON mode / structured output), embedding 1536 chiều (`text-embedding-3-small`) |
| Thiếu công thức | LLM web search → chuẩn hoá → lưu ngược vào DB (kèm embedding) |
| Thanh toán | **VietQR qua SePay**, webhook xác nhận tự động. MoMo không cấp sandbox nên không dùng |
| Sổ tiết kiệm | Sổ cái trong app (slide ghi: sau này kết nối ngân hàng) |
| Giao hàng | Giả lập trạng thái |
| UI & Design System | `/` landing page dạng web thường (kèm lối vào **Demo tự chạy 8 bước** `/workspace/demo` và **Dùng thử tự do**); `/workspace` hiển thị app trong khung điện thoại `390×844` (full-screen trên mobile thật). **Đã chốt hướng GUI Savory** (dựa trên tinh thần Apple/Bevel trong `DESIGN.md` kết hợp app nấu ăn Crouton/Jow/KptnCook): nền kem ấm `#FAF6F0`, thẻ trắng `#FFFFFF`, chữ/nút đậm `#191A18`, điểm nhấn cam đất `#E84C2B` & xanh tiết kiệm `#15803D` |
| Ngoài MVP | Chat sửa plan, chụp tủ lạnh/hoá đơn, chống lừa đảo, dashboard siêu thị, GPS → slide "Future pathway" |

## 3. Vai trò

| Người | Vai trò | Phụ trách chính |
|---|---|---|
| **Khoa** | Frontend | Landing, khung điện thoại `/workspace`, onboarding, màn plan tuần, màn công thức, chấm sao |
| **Đăng** | AI engineer | Nạp công thức + embedding, RAG pgvector, prompt + JSON schema tạo plan, fallback web search, hồ sơ khẩu vị, map nguyên liệu → bảng giá |
| **Dũng** | Frontend (+ backend fintech, *tạm giao*) | Repo/Vercel/Supabase, schema + migration, API routes, giỏ hàng, VietQR + webhook SePay, ví bữa ăn, sổ tiết kiệm, các màn fintech |

> ⚠️ **Đang chờ xác nhận:** đội có 2 frontend và chưa ai nhận backend. Tạm thời phần backend (schema, API, SePay, ví/sổ tiết kiệm) giao cho Dũng. Nếu đội chia lại, chỉ cần chuyển mục "Backend" trong file của Dũng sang người khác, contract ở mục 6 giữ nguyên.

## 4. Roadmap 4 ngày

| Ngày | Mục tiêu | ✅ Mốc phải đạt |
|---|---|---|
| **T7 28/11** — Nền móng | Repo, deploy, DB, dữ liệu, onboarding | Điền form onboarding → dữ liệu lưu vào DB, chạy được trên link Vercel |
| **CN 29/11** — AI lõi | RAG + plan + công thức + chấm sao | Nhập ngân sách 600k → ra plan 7 ngày có công thức |
| **T2 30/11** — Fintech | Giỏ hàng, VietQR, webhook, ví, tiết kiệm | Đi hết luồng từ khai báo → tiền dư vào sổ tiết kiệm, không lỗi |
| **T3 1/12** — Hoàn thiện | GUI, dữ liệu demo, bài nộp | **20h nộp bài** |

Lịch ngày 1/12:
- 8–12h: chốt GUI, nạp dữ liệu demo, sửa lỗi. **12h ngừng thêm tính năng.**
- 12–16h: slide 10 trang (có Future pathway), PDF hướng dẫn 1 trang, README, file zip.
- 16–19h: quay + dựng video 3 phút. Kiểm tra link trên máy khác, mạng 4G.
- 20h: nộp.

Điểm đồng bộ cả đội mỗi ngày: **12h** (chặn ở đâu?) và **21h** (demo mốc của ngày trên link Vercel).

## 5. Kiến trúc & cấu trúc thư mục

```
Trình duyệt (/ và /workspace)
   │
Next.js trên Vercel
   ├─ app/(landing)/page.tsx           ← Khoa
   ├─ app/workspace/**                 ← Khoa (onboarding, plan, recipe) + Dũng (cart, pay, wallet)
   ├─ app/api/**                       ← Dũng (route mỏng, gọi lib/)
   ├─ lib/ai/**                        ← Đăng (rag, plan, websearch, taste)
   ├─ lib/payments/**, lib/wallet/**   ← Dũng
   ├─ lib/types.ts                     ← CHUNG, sửa phải báo nhóm
   └─ scripts/seed-*.ts                ← Đăng (recipes), Dũng (prices)
   │
Supabase (Postgres + pgvector + Auth)   ← migration: Dũng
OpenAI API                              ← Đăng
SePay (VietQR + webhook)                ← Dũng
```

Quy ước làm việc:
- Nhánh `main` luôn deploy được. Mỗi người làm trên nhánh `khoa/...`, `dang/...`, `dung/...`, mở PR nhỏ, người khác xem nhanh rồi merge.
- Chỉ sửa thư mục của mình. `lib/types.ts` và migration là chỗ dùng chung: sửa thì nhắn nhóm trước.
- Biến môi trường để trong Vercel + `.env.local` (không commit): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `SEPAY_API_KEY`, `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE`.
- Khi API chưa xong, frontend dùng **mock JSON đúng contract** ở `lib/mocks/` để không phải chờ.

## 6. Contract chung (nguồn sự thật cho cả đội)

### 6.1 Bảng dữ liệu (Supabase)

| Bảng | Cột chính |
|---|---|
| `profiles` | `id` (= auth user), `display_name`, `household_size` (tổng khẩu phần quy đổi, `>= 1`, không giới hạn cứng trần), `adults`, `kids`, `diet` (`none`/`eat_clean`/`high_protein`/`vegetarian`/`vegan`/`keto`/`low_carb`/`mediterranean`/`low_sugar`), `cuisines text[]`, `cuisine_subregions text[]`, `allergies text[]`, `dislikes text[]`, `pantry_items text[]` (đồ sẵn có ở nhà), `meals text[]` (`breakfast`/`lunch`/`dinner`), `days int[]` (`1..7`), `equipment text[]` (10 thiết bị phổ biến), `cook_time_max_min`, `weekly_budget_vnd int` (`>= 100000`), `goal` (`maintain`/`lose`/`gain`), `keep_goal_simple bool`, `macro_targets jsonb` |
| `recipes` | `id`, `name`, `cuisine`, `meal_type text[]` (`breakfast`/`lunch`/`dinner`), `diet_tags text[]`, `allergens text[]`, `equipment text[]`, `cook_time_min`, `base_servings`, `steps jsonb`, `macros jsonb` (mỗi khẩu phần: `kcal, protein_g, carb_g, fat_g`), `image_url`, `source` (`seed`/`web`), `source_name` (tên nguồn công thức hiển thị ở tab Cách nấu), `source_url`, `embedding vector(1536)` |
| `ingredients` | `id`, `name` (chuẩn hoá, không dấu khi so khớp: `name_norm`), `unit` (`g`/`ml`/`cái`) |
| `recipe_ingredients` | `recipe_id`, `ingredient_id`, `qty`, `unit` (theo `base_servings`) |
| `ingredient_prices` | `ingredient_id`, `store` (`bhx`/`winmart`/`go`/`coop`), `product_name`, `pack_qty`, `pack_unit`, `price_vnd`, `url`, `fetched_at` |
| `meal_plans` | `id`, `user_id`, `week_start date`, `budget_vnd`, `est_cost_vnd`, `status` (`draft`/`active`/`done`), `plan_json jsonb` |
| `ratings` | `user_id`, `recipe_id`, `stars 1–5`, `comment`, `created_at` |
| `taste_profiles` | `user_id`, `summary text`, `liked_tags jsonb`, `disliked_tags jsonb`, `embedding vector(1536)`, `updated_at` |
| `orders` | `id`, `user_id`, `plan_id`, `store`, `items jsonb`, `total_vnd`, `status` (`pending`/`paid`/`delivering`/`delivered`), `pay_code` (vd `MB7K2Q`), `paid_at` |
| `payments` | `id`, `order_id`, `provider` (`sepay`), `amount_vnd`, `raw jsonb`, `sepay_txn_id unique` |
| `wallet_ledger` | `id`, `user_id`, `week_start`, `type` (`budget`/`spend`/`to_savings`), `amount_vnd` (+/−), `ref_id`, `created_at` |
| `savings_ledger` | `id`, `user_id`, `amount_vnd`, `note`, `created_at` |

### 6.2 Kiểu dữ liệu chính (`lib/types.ts`)

```ts
export type MacroTargets = {
  kcal_per_day: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
};

export type Profile = {
  household_size: number;          // >= 1 (quy đổi adults + kids*0.5, bỏ giới hạn cứng trần)
  adults?: number;
  kids?: number;
  diet: string;                    // 'none' | 'eat_clean' | 'high_protein' | 'vegetarian' | 'vegan' | 'keto' | 'low_carb' | 'mediterranean' | 'low_sugar'
  cuisines?: string[];             // ['viet_nam', 'a_dong', 'au_my']
  cuisine_subregions?: string[];   // ['Miền Bắc', 'Miền Nam', 'Hàn Quốc', 'Mì Ý', ...]
  allergies: string[];             // ['tôm','đậu phộng']
  dislikes: string[];
  pantry_items?: string[];         // ['Muối', 'Gạo', 'Trứng gà', ...]
  meals?: ('breakfast' | 'lunch' | 'dinner')[];
  days?: (1 | 2 | 3 | 4 | 5 | 6 | 7)[];
  equipment: string[];             // ['stove','rice_cooker','air_fryer','nonstick_pan','microwave','oven','blender','pressure_cooker','electric_pot','steamer']
  cook_time_max_min: number;       // 15 | 30 | 60
  weekly_budget_vnd: number;       // >= 100000, vd 600000
  goal: 'maintain' | 'lose' | 'gain';
  keep_goal_simple?: boolean;
  macro_targets?: MacroTargets | null;
};

export type PlanMeal = {
  day: 1|2|3|4|5|6|7;
  meal: 'breakfast' | 'lunch' | 'dinner';
  recipe_id: string;
  recipe_name: string;
  servings: number;
  est_cost_vnd: number;
  kcal_per_serving: number;
  reason: string;                  // AI giải thích ngắn vì sao chọn món
};

export type WeeklyPlan = {
  plan_id: string;
  week_start: string;              // 'YYYY-MM-DD'
  budget_vnd: number;
  est_cost_vnd: number;            // phải <= budget_vnd
  meals: PlanMeal[];               // 21 bữa (hoặc ít hơn nếu user bỏ bữa sáng)
  summary: string;                 // 1–2 câu tóm tắt cho người dùng
};

export type Recipe = {
  id: string; name: string; image_url?: string;
  cook_time_min: number; base_servings: number;
  ingredients: { name: string; qty: number; unit: string }[];
  steps: { n: number; text: string; minutes?: number }[];
  macros: { kcal: number; protein_g: number; carb_g: number; fat_g: number }; // mỗi khẩu phần
  source: 'seed' | 'web'; source_name?: string; source_url?: string;
};

export type CartItem = {
  ingredient_id: string; name: string;
  need_qty: number; need_unit: string;       // tổng cần cho cả tuần
  product_name: string; pack_qty: number; pack_unit: string;
  packs: number; unit_price_vnd: number; line_total_vnd: number;
  store: 'bhx' | 'winmart' | 'go' | 'coop'; url?: string;
};

export type Cart = { plan_id: string; store: string; items: CartItem[]; total_vnd: number };

export type Wallet = {
  week_start: string; budget_vnd: number; spent_vnd: number;
  remaining_vnd: number; savings_total_vnd: number;
};
```

### 6.3 API routes

| Method + path | Body / query | Trả về | Chủ |
|---|---|---|---|
| `POST /api/profile` | `Profile` | `{ ok: true }` | Dũng |
| `GET /api/profile` | | `Profile` | Dũng |
| `POST /api/plan/generate` | `{ budget_vnd?: number }` (mặc định lấy từ profile) | `WeeklyPlan` | Dũng (route) gọi `generateWeeklyPlan()` của Đăng |
| `GET /api/plan/current` | | `WeeklyPlan \| null` | Dũng |
| `POST /api/plan/swap` | `{ plan_id, day, meal }` | `WeeklyPlan` (đổi 1 món, giữ ngân sách) | Dũng → Đăng |
| `GET /api/recipes/[id]?servings=4` | | `Recipe` (đã scale nguyên liệu + macros tổng) | Dũng → Đăng |
| `POST /api/ratings` | `{ recipe_id, stars, comment? }` | `{ ok: true }` (kích hoạt cập nhật hồ sơ khẩu vị) | Dũng → Đăng |
| `GET /api/taste` | | `{ summary, liked_tags, disliked_tags }` | Dũng → Đăng |
| `POST /api/cart/from-plan` | `{ plan_id, store? }` | `Cart` | Dũng |
| `POST /api/orders` | `{ plan_id, store }` | `{ order_id, total_vnd, pay_code, qr_url }` | Dũng |
| `GET /api/orders/[id]` | | `{ status, paid_at? }` (frontend poll 3 giây/lần) | Dũng |
| `POST /api/webhooks/sepay` | payload SePay | `{ success: true }` | Dũng |
| `GET /api/wallet` | | `Wallet` | Dũng |
| `POST /api/savings/transfer` | `{ amount_vnd }` (≤ `remaining_vnd`) | `Wallet` | Dũng |

Lỗi trả về thống nhất: `{ error: { code: string, message: string } }` với HTTP 4xx/5xx. `message` bằng tiếng Việt để hiển thị thẳng cho người dùng.

### 6.4 Hàm AI Đăng cung cấp (`lib/ai/index.ts`)

```ts
generateWeeklyPlan(userId: string, profile: Profile, budgetVnd: number): Promise<WeeklyPlan>
swapMeal(plan: WeeklyPlan, day: number, meal: string, profile: Profile): Promise<WeeklyPlan>
getRecipe(recipeId: string, servings: number): Promise<Recipe>
updateTasteProfile(userId: string): Promise<void>
getTasteProfile(userId: string): Promise<{ summary: string; liked_tags: string[]; disliked_tags: string[] }>
estimateIngredientCost(ingredientId: string, qty: number, unit: string, store?: string): Promise<number>
```

## 7. Bàn giao giữa các người

| Khi nào | Ai → ai | Bàn giao gì |
|---|---|---|
| 28/11 sáng | Dũng → cả đội | Repo + link Vercel + Supabase key, `lib/types.ts` |
| 28/11 chiều | Dũng → Đăng | Migration có bảng `recipes`, `ingredients`, `ingredient_prices` + pgvector |
| 28/11 chiều | Đăng → Khoa | 5 plan mẫu + 5 recipe mẫu dạng JSON trong `lib/mocks/` |
| 28/11 tối | Dũng → Khoa | `POST/GET /api/profile` chạy được |
| 29/11 trưa | Đăng → Dũng | `generateWeeklyPlan()` chạy được để Dũng nối route |
| 29/11 tối | Đăng → Dũng | `estimateIngredientCost()` + mapping nguyên liệu ↔ giá, để dựng giỏ hàng |
| 30/11 trưa | Dũng → Khoa | Màn giỏ hàng / QR / ví nằm trong khung điện thoại chung |
| 30/11 tối | Cả đội | Chạy thử end-to-end trên link Vercel |
| 1/12 sáng | Tuấn → Khoa, Dũng | Ý tưởng GUI để áp vào |

## 8. Tài khoản dùng thử cho BGK

- Email `demo@<tên-app>.vn` / mật khẩu ghi trong PDF hướng dẫn. Đã có sẵn hồ sơ, 1 plan tuần, vài lượt chấm sao, 1 đơn đã thanh toán, số dư tiết kiệm.
- Nút **"Dùng thử nhanh"** trên landing đăng nhập thẳng tài khoản demo.
- Thanh toán demo: SePay sandbox / giả lập webhook, hoặc chuyển thật vài nghìn đồng vào tài khoản đội.

## 9. Bài nộp (hạn 22h 1/12)

| Bài | Ai chính | Yêu cầu |
|---|---|---|
| PDF hướng dẫn | Dũng | ≤ 1 trang A4: link, tài khoản thử, 5 bước dùng thử |
| Mã nguồn .zip + README | Dũng | README: giới thiệu, kiến trúc, cách chạy, biến môi trường (không kèm key) |
| Slide PDF | Khoa + cả đội | ≤ 10 trang, có trang Future pathway. **Không sửa được sau khi nộp** |
| Video MP4 | Khoa + Đăng | ≤ 3 phút, quay luồng thật trên link Vercel |

## 10. Rủi ro và cách đỡ

| Rủi ro | Cách đỡ |
|---|---|
| LLM chậm (>20s) khi tạo plan | Hiển thị tiến trình; RAG lọc trước rồi LLM chỉ chọn trong ~40 ứng viên; cache plan demo |
| LLM trả JSON sai / vượt ngân sách | Structured output + validate bằng zod; nếu vượt thì code tự đổi món rẻ hơn, thử lại tối đa 2 lần |
| Thiếu giá nguyên liệu | Giá trung vị theo nhóm (rau, thịt, cá...) làm dự phòng, ghi "giá ước tính" |
| Webhook SePay không về lúc demo | Nút "Giả lập thanh toán" (mọi tài khoản, chỉ đơn của chính mình) gọi cùng logic xác nhận |
| Hết quota OpenAI | Đặt hạn mức chi tiêu, có sẵn plan demo đã lưu |
| Trễ tiến độ | 12h 1/12 ngừng tính năng. Thứ tự cắt: swap món → web search → hồ sơ khẩu vị. **Không cắt**: plan, công thức, giỏ hàng, VietQR, tiết kiệm |
