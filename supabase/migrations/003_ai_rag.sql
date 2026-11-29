-- Savory · 003_ai_rag: Mở rộng Song ngữ + Cột giá ước tính + Hàm RPC match_recipes (Phần AI - Đăng)
-- Chạy sau `001_init.sql` và `002_store_prices.sql` của Dũng (không sửa các file migration trước).

alter table public.profiles
  add column if not exists locale text not null default 'vi' check (locale in ('vi', 'en'));

alter table public.ingredients
  add column if not exists name_en text,
  add column if not exists aliases text[] not null default '{}';

alter table public.recipes
  add column if not exists name_en text,
  add column if not exists cuisine_subregion text,
  add column if not exists est_cost_per_serving_vnd int not null default 20000,
  add column if not exists steps_en jsonb;

alter table public.taste_profiles
  add column if not exists summary_en text,
  add column if not exists liked_tags_en jsonb not null default '[]'::jsonb,
  add column if not exists disliked_tags_en jsonb not null default '[]'::jsonb;

-- Hàm RPC match_recipes:
-- 1. Đặt hnsw.ef_search = 400 để triệt tiêu lỗi HNSW post-filtering làm rớt món hợp lệ trên bảng recipes.
-- 2. Khóa chính r.id trả về đúng kiểu `uuid` khớp `001_init.sql`.
-- 3. Lọc cứng dị ứng trên cả mảng r.allergens LẪN bảng liên kết recipe_ingredients -> ingredients.name_norm.
create or replace function public.match_recipes(
  query_embedding vector(1536),
  filter_meal_type text default null,
  filter_diet text default 'none',
  excluded_allergens text[] default '{}',
  excluded_ingredient_norms text[] default '{}',
  allowed_equipment text[] default null,
  max_cook_time_min int default 60,
  preferred_cuisines text[] default null,
  match_count int default 40
)
returns table (
  id uuid,
  name text,
  name_en text,
  cuisine text,
  cuisine_subregion text,
  meal_type text[],
  diet_tags text[],
  allergens text[],
  equipment text[],
  cook_time_min int,
  base_servings int,
  est_cost_per_serving_vnd int,
  steps jsonb,
  steps_en jsonb,
  macros jsonb,
  image_url text,
  source text,
  source_name text,
  source_url text,
  similarity float
)
language plpgsql
stable
security invoker
set search_path = public
as $$
begin
  perform set_config('hnsw.ef_search', '400', true);

  return query
  select
    r.id,
    r.name,
    r.name_en,
    r.cuisine,
    r.cuisine_subregion,
    r.meal_type,
    r.diet_tags,
    r.allergens,
    r.equipment,
    r.cook_time_min,
    r.base_servings,
    r.est_cost_per_serving_vnd,
    r.steps,
    r.steps_en,
    r.macros,
    r.image_url,
    r.source,
    r.source_name,
    r.source_url,
    case
      when r.embedding is not null and query_embedding is not null
        then 1 - (r.embedding <=> query_embedding)
      else 0.5
    end as similarity
  from public.recipes r
  where
    (filter_meal_type is null or filter_meal_type = any(r.meal_type))
    and (
      filter_diet is null
      or filter_diet = 'none'
      or filter_diet = any(r.diet_tags)
      or (filter_diet = 'vegetarian' and 'vegan' = any(r.diet_tags))
    )
    and (max_cook_time_min is null or r.cook_time_min <= max_cook_time_min)
    and (allowed_equipment is null or r.equipment <@ allowed_equipment)
    and (
      cardinality(excluded_allergens) = 0
      or not (r.allergens && excluded_allergens)
    )
    and (
      cardinality(excluded_ingredient_norms) = 0
      or not exists (
        select 1
        from public.recipe_ingredients ri
        join public.ingredients i on i.id = ri.ingredient_id
        where ri.recipe_id = r.id
          and i.name_norm = any(excluded_ingredient_norms)
      )
    )
  order by
    case
      when preferred_cuisines is not null and cardinality(preferred_cuisines) > 0 and r.cuisine = any(preferred_cuisines)
        then 0
      else 1
    end asc,
    case
      when r.embedding is not null and query_embedding is not null
        then (r.embedding <=> query_embedding)
      else 0.5
    end asc
  limit match_count;
end;
$$;
