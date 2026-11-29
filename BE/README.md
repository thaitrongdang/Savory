# Savory Backend & RAG AI (`BE/`)

Thư mục dành riêng cho **Đăng (AI RAG)** và **Dũng (Supabase / SePay Fintech)**:

- `supabase/migrations/`: File SQL tạo bảng (`profiles`, `recipes`, `ingredients`, `recipe_ingredients`, `ingredient_prices`, `meal_plans`, `ratings`, `taste_profiles`, `orders`, `payments`, `wallet_ledger`, `savings_ledger`) và bật extension `pgvector`.
- `scripts/`: Script nạp kho 200+ món Việt kèm embedding 1536 chiều (`text-embedding-3-small`) và bảng giá thật từ 4 chuỗi siêu thị (BHX, WinMart, GO!, Co.op Online).
- `ai/`: Prompt template, JSON schema structured output, và logic RAG/fallback web search (đấu nối trực tiếp vào `FE/lib/ai/index.ts`).

Toàn bộ API contract dùng chung đã được định nghĩa sẵn tại `FE/lib/api/contracts.ts` theo đúng mục 6 của `PROJECT.md`.
