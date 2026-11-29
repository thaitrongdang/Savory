# Đăng — AI engineer (Savory)

> Đọc [PROJECT.md](./PROJECT.md) trước, nhất là **mục 6 (contract)**. File này chỉ ghi phần việc của Đăng.
> AI là lõi chấm điểm của đề. Ưu tiên: plan **đúng ngân sách, đúng dị ứng**, trả về **nhanh** và **ổn định**, rồi mới đến thông minh hơn.
>
> **Cập nhật mới từ FE (28/11):**
> - `Profile` có thêm: `adults`, `kids` (quy đổi `household_size`), `meals` (`breakfast`/`lunch`/`dinner`), `days` (`1..7`), 9 `diet`, `cuisines` + `cuisine_subregions` (Việt Bắc/Trung/Nam, Á Đông Hàn/Nhật/Thái/Hoa, Âu–Mỹ Mì Ý/Áp chảo/Salad/Sandwich), `pantry_items` (đồ sẵn có ở nhà để ưu tiên tận dụng), 10 `equipment`, và `macro_targets` (hoặc `keep_goal_simple: true`).
> - `Recipe` cần trả thêm `source_name` + `source_url` để màn Cách nấu luôn hiển thị rõ nguồn lấy công thức.
> - Khi user chấm **≤ 3 sao**, FE sẽ gửi kèm `comment` (feedback góp ý cụ thể) trong `POST /api/ratings` → `updateTasteProfile()` đọc thêm `comment` để điều chỉnh khẩu vị chính xác hơn.

## Tiến độ (cập nhật 29/11 chiều tối)

**Đã hoàn thành code & kiểm định tự động (`lib/ai/**`, `app/api/_lib/ai.ts`, `tests/ai/**`):**
- **Migration `003_ai_rag.sql` đã chạy thành công trên Supabase thật (`savory`):** bổ sung cột song ngữ (`name_en`, `cuisine_subregion`, `est_cost_per_serving_vnd`, `steps_en`, `taste_profiles.*_en`) và hàm RPC `public.match_recipes` (`pgvector` HNSW `ef_search = 400`, khóa chính `uuid`).
- **Kho công thức & nguyên liệu chuẩn hóa:** **192 nguyên liệu** (UUID v5 cố định, `name_norm` duy nhất 100%, khớp 15 mã `category` của `store_prices`, có hàm gợi ý `searchIngredients(query, locale)` `< 2ms`) + **266 công thức song ngữ VI/EN** chuẩn định lượng (`g` / `ml` / `cái`), phủ đủ tất cả chế độ ăn trong `DIETS`.
- **Giải quyết triệt để bài toán lệch giá giỏ hàng (1,24 triệu vs 600k):** `lib/ai/cost.ts` + `lib/ai/plan.ts` tích hợp trực tiếp 3.621 sản phẩm Co.op & GO! (`002_store_prices.sql`) và dùng chung hàm khớp gói + làm tròn định lượng với `lib/payments/cart.ts` của Dũng → **sai số `0đ` giữa `plan.est_cost_vnd` và `/api/cart/from-plan`** (hồ sơ BGK Demo 2.5 người / 21 bữa đạt **`578.700đ / 600.000đ`**).
- **Benchmark & Test:** `npm run test:ai` đạt **16/16 PASS**; `npm run eval:ai` (10 kịch bản người dùng VI & EN) đạt **10/10 PASS** (`0` rò rỉ dị ứng, `0` vượt ngân sách, `swapMeal` `< 150ms`); `next build` & `eslint` xanh 100%.

**Đang chờ (1 bước cuối):**
- Nhận `OPENAI_API_KEY` mới để chạy `npm run seed:recipes` (sinh vector 1536 chiều thật đẩy vào Supabase) → chạy tiếp `npx tsx --env-file=.env.local scripts/seed-prices.ts` của Dũng để lấp đầy bảng `ingredient_prices`.

## Phạm vi

- `lib/ai/**`: `embed.ts`, `rag.ts`, `plan.ts`, `websearch.ts`, `taste.ts`, `cost.ts`, `index.ts` (export các hàm ở PROJECT.md mục 6.4)
- `scripts/seed-recipes.ts`: nạp công thức + embedding
- Chuẩn hoá tên nguyên liệu và map sang `ingredient_prices`
- `lib/mocks/plan.json`, `lib/mocks/recipe.json` cho frontend
- Cùng quay video + viết trang slide "AI hoạt động thế nào" ngày 1/12

Không sửa: `app/**` (trừ khi Dũng nhờ), migration (nhờ Dũng thêm cột nếu cần).

---

## Thứ 7, 28/11 — Dữ liệu & embedding

**Sáng**
- [ ] Chốt nguồn ~200 món Việt (cơm nhà, bún/phở, chay, ăn sáng). Có thể cho LLM sinh rồi người duyệt nhanh, hoặc lấy từ nguồn công khai. Mỗi món đủ trường của bảng `recipes` + `recipe_ingredients`.
- [ ] Danh sách tag cố định (để lọc được): `diet_tags`, `allergens` (`tôm`, `cua`, `cá`, `đậu phộng`, `sữa`, `trứng`, `gluten`, `đậu nành`...), `equipment`, `meal_type`.
- [ ] Viết `lib/mocks/plan.json` (đúng kiểu `WeeklyPlan`) và `recipe.json` (đúng kiểu `Recipe`), đẩy sớm để Khoa làm UI.

**Chiều** (sau khi Dũng có migration)
- [ ] `scripts/seed-recipes.ts`: chuẩn hoá → insert → tạo embedding `text-embedding-3-small` (1536 chiều) từ chuỗi "tên + nguyên liệu + tag + cách nấu tóm tắt". Tạo index HNSW/ivfflat.
- [ ] Hàm SQL `match_recipes(query_embedding, filters, k)` (nhờ Dũng đưa vào migration): lọc cứng **loại dị ứng**, chế độ ăn, thiết bị, thời gian nấu, `meal_type`, rồi sắp theo cosine.
- [ ] Bảng `ingredients` chuẩn hoá tên (bỏ dấu, số ít, đồng nghĩa: "thịt heo" = "thịt lợn").

**Tối**
- [ ] Kiểm tra nhanh: 5 truy vấn ("ít dầu mỡ, nhanh", "dị ứng tôm", "ăn chay"...) trả món hợp lý, không lọt dị ứng.

✅ **Mốc:** ≥ 200 món có embedding trong DB, `match_recipes` lọc dị ứng đúng 100% trên bộ test.

## Chủ nhật, 29/11 — AI lõi

**Sáng — tạo plan (`plan.ts`)**
- [ ] Luồng: profile (gồm `adults/kids`, `meals/days`, `cuisines/cuisine_subregions`, `pantry_items`, `macro_targets` nếu có) + hồ sơ khẩu vị → tạo câu truy vấn → `match_recipes` lấy ~40 ứng viên mỗi loại bữa → gửi LLM danh sách rút gọn (id, tên, tag, kcal, giá ước tính/khẩu phần, ưu tiên tận dụng `pantry_items`) → LLM chọn đúng số bữa theo `meals × days` theo **JSON schema** (structured output) → code kiểm tra.
- [ ] Kiểm tra bằng code (không tin LLM): mọi `recipe_id` có trong ứng viên, không dị ứng, không lặp món quá 2 lần/tuần, **`est_cost_vnd ≤ budget_vnd`**. Vượt thì đổi món đắt nhất bằng món rẻ hơn cùng loại; vẫn vượt thì gọi lại LLM (tối đa 2 lần).
- [ ] Trả `reason` 1 câu tiếng Việt cho mỗi bữa và `summary` cho cả tuần.
- [ ] Mục tiêu: **≤ 15 giây**. Log thời gian và token mỗi lần gọi.
- [ ] Bàn giao `generateWeeklyPlan()` cho Dũng trước 12h.

**Chiều — công thức & web search**
- [ ] `getRecipe(id, servings)`: scale nguyên liệu theo `servings / base_servings`, làm tròn hợp lý (trứng là số nguyên, gia vị giữ đơn vị muỗng), macros vẫn theo khẩu phần, **kèm `source_name` và `source_url`** để hiển thị nguồn công thức ở tab Cách nấu.
- [ ] `websearch.ts`: khi ứng viên sau lọc < 10 món cho một loại bữa, gọi OpenAI có web search tìm công thức hợp điều kiện → ép về đúng schema `Recipe` → kiểm tra dị ứng → lưu vào DB với `source: 'web'`, `source_name`, `source_url`, kèm embedding. Giới hạn 3 món mỗi lần tạo plan để không chậm.
- [ ] `swapMeal()`: đổi 1 bữa sang món khác cùng loại, giữ tổng ≤ ngân sách (làm nếu kịp).

**Tối — hồ sơ khẩu vị (`taste.ts`)**
- [ ] `updateTasteProfile(userId)`: sau mỗi lượt chấm sao, tính lại: món 4–5 sao → tag thích, **1–3 sao (kèm `comment` feedback từ người dùng)** → tag/lý do không thích; embedding khẩu vị = trung bình có trọng số embedding các món (sao − 3). LLM tổng hợp cả `comment` viết `summary` 1–2 câu ("Bạn thích món kho, canh chua; muốn tránh món nhiều dầu mỡ").
- [ ] Plan sau dùng hồ sơ: cộng điểm theo cosine với embedding khẩu vị, đưa `summary` vào prompt.

✅ **Mốc:** nhập 600k → plan 7 ngày có công thức, đúng ngân sách, không dị ứng; chấm 1 sao một món thì plan sau tránh món/tag đó.

## Thứ 2, 30/11 — Giá & chạy thử

**Sáng — giá nguyên liệu (`cost.ts`)**
- [ ] Đọc dữ liệu từ `/mnt/project-files/momo-contest/prices/` (thread khác đang thu thập từ BHX, WinMart, GO!, Co.op). Cùng Dũng nạp vào `ingredient_prices`.
- [ ] Map `ingredients` ↔ sản phẩm siêu thị: khớp tên chuẩn hoá trước, không khớp thì dùng embedding tên + LLM xác nhận. Lưu bảng mapping để không phải làm lại.
- [ ] `estimateIngredientCost(ingredientId, qty, unit, store?)`: quy đổi đơn vị, tính theo giá/gram; thiếu giá thì dùng giá trung vị của nhóm và đánh dấu ước tính.
- [ ] Bàn giao cho Dũng để dựng giỏ hàng.

**Chiều**
- [ ] Chạy 10 hồ sơ khác nhau (1 người / 4 người, chay, dị ứng tôm, 400k / 900k). Ghi: thời gian, chi phí ước tính vs ngân sách, lỗi dị ứng, JSON lỗi. Sửa prompt/kiểm tra đến khi 10/10 đạt.
- [ ] Đặt hạn mức chi tiêu OpenAI; có xử lý khi API lỗi (thông báo tiếng Việt, gợi ý plan mẫu).

**Tối**
- [ ] Chạy thử end-to-end với cả đội, sửa lỗi phần AI.
- [ ] Tạo sẵn dữ liệu cho tài khoản demo: plan tuần hiện tại, 5–8 lượt chấm sao, hồ sơ khẩu vị đã có summary.

✅ **Mốc:** cả luồng chạy, chi phí plan khớp với tổng giỏ hàng (lệch ≤ 10%).

## Thứ 3, 1/12 — Hoàn thiện & nộp

- [ ] **8–12h:** sửa lỗi, tối ưu tốc độ, chốt dữ liệu demo. **12h ngừng thêm tính năng.**
- [ ] **12–16h:** viết 2 trang slide: "AI hoạt động thế nào" (sơ đồ RAG → LLM → kiểm tra → hồ sơ khẩu vị) và số liệu thử (thời gian, % đúng ngân sách, 0 lỗi dị ứng). Đóng góp phần AI trong README.
- [ ] **16–19h:** cùng Khoa quay và dựng video, đoạn giải thích AI.

---

## Phụ thuộc

| Cần | Từ ai | Khi nào | Nếu chưa có |
|---|---|---|---|
| Migration `recipes`, `ingredients`, `recipe_ingredients`, `taste_profiles`, pgvector | Dũng | 28/11 chiều | Viết SQL gửi Dũng review, tự chạy trên Supabase |
| Route gọi hàm AI (`/api/plan/*`, `/api/recipes/*`, `/api/ratings`) | Dũng | 29/11 chiều | Test bằng script `tsx` |
| File giá từ 4 siêu thị | Thread thu thập giá | 29–30/11 | Giá trung vị theo nhóm nguyên liệu |

## Bàn giao đi

| Cho ai | Gì | Khi nào |
|---|---|---|
| Khoa | `lib/mocks/plan.json`, `recipe.json` | 28/11 chiều |
| Dũng | `generateWeeklyPlan()`, `getRecipe()` | 29/11 trưa |
| Dũng | `updateTasteProfile()`, `getTasteProfile()`, `swapMeal()` | 29/11 tối |
| Dũng | `estimateIngredientCost()` + mapping giá | 30/11 trưa |

## Tiêu chí hoàn thành

- 0 lỗi dị ứng trên bộ 10 hồ sơ test (kiểm tra bằng code, không chỉ nhờ prompt).
- 100% plan có `est_cost_vnd ≤ budget_vnd`.
- Tạo plan ≤ 15 giây (p90), có log thời gian.
- Output luôn qua validate zod; lỗi thì trả thông báo tiếng Việt, không làm sập màn hình.
