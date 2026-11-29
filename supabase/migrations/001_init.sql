-- Savory · 001_init: bảng theo PROJECT.md mục 6.1 + RLS + hàm kích hoạt plan.
-- Chủ file: Dũng. Ai cần thêm cột → nhắn Dũng, thêm bằng migration mới (không sửa file đã chạy).

create extension if not exists vector;
create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- ============ Hồ sơ người dùng ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  household_size numeric not null default 1 check (household_size >= 1),
  adults int check (adults >= 0),
  kids int check (kids >= 0),
  diet text not null default 'none' check (diet in (
    'none', 'eat_clean', 'high_protein', 'vegetarian', 'vegan',
    'keto', 'low_carb', 'mediterranean', 'low_sugar')),
  cuisines text[] not null default '{}',
  cuisine_subregions text[] not null default '{}',
  allergies text[] not null default '{}',
  dislikes text[] not null default '{}',
  pantry_items text[] not null default '{}',
  meals text[] not null default '{breakfast,lunch,dinner}',
  days int[] not null default '{1,2,3,4,5,6,7}',
  equipment text[] not null default '{}',
  cook_time_max_min int not null default 30 check (cook_time_max_min > 0),
  weekly_budget_vnd int not null check (weekly_budget_vnd >= 100000),
  goal text not null default 'maintain' check (goal in ('maintain', 'lose', 'gain')),
  keep_goal_simple boolean not null default false,
  macro_targets jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ Công thức (Đăng seed) ============
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cuisine text,
  meal_type text[] not null default '{}',
  diet_tags text[] not null default '{}',
  allergens text[] not null default '{}',
  equipment text[] not null default '{}',
  cook_time_min int,
  base_servings int not null default 2 check (base_servings > 0),
  steps jsonb not null default '[]',
  macros jsonb,                      -- mỗi khẩu phần: kcal, protein_g, carb_g, fat_g
  image_url text,
  source text not null default 'seed' check (source in ('seed', 'web')),
  source_name text,
  source_url text,
  embedding vector(1536),
  created_at timestamptz not null default now()
);
create index recipes_embedding_idx on public.recipes using hnsw (embedding vector_cosine_ops);
create index recipes_meal_type_idx on public.recipes using gin (meal_type);

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_norm text not null unique,    -- không dấu, chữ thường, để so khớp
  unit text not null default 'g',    -- g | ml | cái
  category text,                     -- nhóm giống store_prices.category (thit_heo, rau_la...) để ước tính giá
  created_at timestamptz not null default now()
);
create index ingredients_name_trgm_idx on public.ingredients using gin (name_norm gin_trgm_ops);

create table public.recipe_ingredients (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id) on delete restrict,
  qty numeric not null check (qty > 0),
  unit text not null,                -- theo base_servings
  primary key (recipe_id, ingredient_id)
);

-- Giá đã map: mỗi nguyên liệu 1 sản phẩm / siêu thị (chỉ Co.op & GO!)
create table public.ingredient_prices (
  id bigserial primary key,
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  store text not null check (store in ('coop', 'go')),
  product_name text not null,
  pack_qty numeric not null check (pack_qty > 0),
  pack_unit text not null,
  price_vnd int not null check (price_vnd >= 0),
  url text,
  is_estimate boolean not null default false,
  fetched_at timestamptz not null default now(),
  unique (ingredient_id, store)
);

-- ============ Plan & khẩu vị ============
create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  budget_vnd int not null,
  est_cost_vnd int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'active', 'done')),
  plan_json jsonb not null,
  created_at timestamptz not null default now()
);
create index meal_plans_user_idx on public.meal_plans (user_id, created_at desc);
create unique index meal_plans_one_active on public.meal_plans (user_id) where status = 'active';

create table public.ratings (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create index ratings_user_idx on public.ratings (user_id, created_at desc);

create table public.taste_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  summary text,
  liked_tags jsonb not null default '[]',
  disliked_tags jsonb not null default '[]',
  embedding vector(1536),
  updated_at timestamptz not null default now()
);

-- ============ Fintech ============
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid references public.meal_plans (id) on delete set null,
  store text not null check (store in ('coop', 'go')),
  items jsonb not null default '[]',
  total_vnd int not null check (total_vnd > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'delivering', 'delivered')),
  pay_code text not null unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  delivered_at timestamptz
);
create index orders_user_idx on public.orders (user_id, created_at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'sepay',
  amount_vnd int not null,
  raw jsonb,
  sepay_txn_id text not null unique,   -- idempotent: webhook gửi lại không ghi 2 lần
  created_at timestamptz not null default now()
);

-- Sổ cái ví: số dư = tổng amount_vnd (không lưu số dư rời)
create table public.wallet_ledger (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  type text not null check (type in ('budget', 'spend', 'to_savings')),
  amount_vnd int not null,             -- budget: +, spend: −, to_savings: −
  ref_id text,
  created_at timestamptz not null default now()
);
create index wallet_ledger_user_week_idx on public.wallet_ledger (user_id, week_start);

create table public.savings_ledger (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  amount_vnd int not null,
  note text,
  ref_id text,
  created_at timestamptz not null default now()
);
create index savings_ledger_user_idx on public.savings_ledger (user_id);

-- Đếm lượt gọi route AI để rate limit
create table public.api_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  created_at timestamptz not null default now()
);
create index api_usage_idx on public.api_usage (user_id, bucket, created_at desc);

-- ============ RLS ============
-- Nguyên tắc: user chỉ đọc dữ liệu của mình. Bảng tiền (plan, đơn, thanh toán, sổ cái)
-- KHÔNG cho client ghi trực tiếp — chỉ server (service role) ghi, để không ai tự cộng tiền bằng anon key.
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.ingredients enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.ingredient_prices enable row level security;
alter table public.meal_plans enable row level security;
alter table public.ratings enable row level security;
alter table public.taste_profiles enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.savings_ledger enable row level security;
alter table public.api_usage enable row level security;

create policy "profiles: đọc của mình" on public.profiles for select using (auth.uid() = id);
create policy "profiles: tạo của mình" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: sửa của mình" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "recipes: đọc công khai" on public.recipes for select using (true);
create policy "ingredients: đọc công khai" on public.ingredients for select using (true);
create policy "recipe_ingredients: đọc công khai" on public.recipe_ingredients for select using (true);
create policy "ingredient_prices: đọc công khai" on public.ingredient_prices for select using (true);

create policy "meal_plans: đọc của mình" on public.meal_plans for select using (auth.uid() = user_id);
create policy "ratings: đọc của mình" on public.ratings for select using (auth.uid() = user_id);
create policy "ratings: tạo của mình" on public.ratings for insert with check (auth.uid() = user_id);
create policy "taste_profiles: đọc của mình" on public.taste_profiles for select using (auth.uid() = user_id);
create policy "orders: đọc của mình" on public.orders for select using (auth.uid() = user_id);
create policy "payments: đọc của mình" on public.payments for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "wallet_ledger: đọc của mình" on public.wallet_ledger for select using (auth.uid() = user_id);
create policy "savings_ledger: đọc của mình" on public.savings_ledger for select using (auth.uid() = user_id);
-- api_usage: không có policy → chỉ service role truy cập.

-- ============ Hàm: kích hoạt plan mới (1 transaction) ============
-- Chuyển plan active cũ → done, lưu plan mới active, và ghi wallet_ledger 'budget'
-- sao cho tổng budget của tuần = p_budget (tạo lại plan trong tuần không cộng ngân sách 2 lần).
create or replace function public.activate_plan(
  p_user uuid,
  p_week_start date,
  p_budget int,
  p_est_cost int,
  p_plan jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_existing int;
begin
  perform pg_advisory_xact_lock(hashtext('wallet:' || p_user::text));

  update meal_plans set status = 'done' where user_id = p_user and status = 'active';

  insert into meal_plans (user_id, week_start, budget_vnd, est_cost_vnd, status, plan_json)
  values (p_user, p_week_start, p_budget, p_est_cost, 'active', p_plan)
  returning id into v_id;

  update meal_plans
     set plan_json = jsonb_set(plan_json, '{plan_id}', to_jsonb(v_id::text))
   where id = v_id;

  select coalesce(sum(amount_vnd), 0) into v_existing
    from wallet_ledger
   where user_id = p_user and week_start = p_week_start and type = 'budget';

  if p_budget <> v_existing then
    insert into wallet_ledger (user_id, week_start, type, amount_vnd, ref_id)
    values (p_user, p_week_start, 'budget', p_budget - v_existing, v_id::text);
  end if;

  return v_id;
end;
$$;

revoke all on function public.activate_plan(uuid, date, int, int, jsonb) from public, anon, authenticated;
grant execute on function public.activate_plan(uuid, date, int, int, jsonb) to service_role;
