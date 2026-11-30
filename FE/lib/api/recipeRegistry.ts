import type { Recipe } from '@/lib/types'

/**
 * Kho món lấy từ API (`GET /api/recipes/[id]`), để các màn đang tra món qua `recipeById()`
 * hiển thị được món thật trong DB (id UUID) bên cạnh 12 món mẫu của `data/mock.ts`.
 * Lưu vào localStorage để tải lại trang vẫn còn.
 */
// v2: bỏ điểm đánh giá giả lưu ở bản cũ, lấy lại số lượt chấm thật từ API
const STORAGE_KEY = 'savory.apiRecipes.v2'
const MAX_KEEP = 200

const registry = new Map<string, Recipe>()
let loaded = false

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    for (const r of JSON.parse(raw) as Recipe[]) if (r?.id) registry.set(r.id, r)
  } catch {
    /* dữ liệu hỏng: bỏ qua */
  }
}

function save() {
  if (typeof window === 'undefined') return
  try {
    const list = [...registry.values()].slice(-MAX_KEEP)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* hết dung lượng: vẫn giữ trong bộ nhớ */
  }
}

export function getApiRecipe(id: string): Recipe | undefined {
  load()
  return registry.get(id)
}

export function listApiRecipes(): Recipe[] {
  load()
  return [...registry.values()]
}

export function registerApiRecipes(recipes: Recipe[]) {
  load()
  for (const r of recipes) registry.set(r.id, r)
  save()
}
