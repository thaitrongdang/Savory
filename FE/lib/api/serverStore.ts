/**
 * In-memory development store powering the 14 `/api/*` routes until Dũng wires Supabase Postgres + SePay.
 * Keeps end-to-end API testing functional with zero external credentials required.
 */

import { defaultProfile } from '@/data/mock'
import type {
  ApiOrderStatusResponse,
  ApiProfile,
  ApiTasteProfile,
  ApiWallet,
  ApiWeeklyPlan,
} from './contracts'

// Hồ sơ mặc định cho các route mock còn lại (orders, wallet, savings, webhook — thay bằng bản thật ngày 30/11).
const defaultApiProfileFallback: ApiProfile = {
  household_size: defaultProfile.adults + defaultProfile.children * 0.5,
  adults: defaultProfile.adults,
  kids: defaultProfile.children,
  diet: 'none',
  cuisines: ['viet_nam'],
  cuisine_subregions: ['Miền Nam'],
  allergies: defaultProfile.allergies,
  dislikes: defaultProfile.dislikes,
  pantry_items: defaultProfile.pantry,
  meals: ['lunch', 'dinner'],
  days: [1, 2, 3, 4, 5, 6, 7],
  equipment: ['stove', 'rice_cooker', 'air_fryer', 'nonstick_pan'],
  cook_time_max_min: defaultProfile.maxCookMinutes,
  weekly_budget_vnd: defaultProfile.weeklyBudget,
  goal: 'maintain',
  keep_goal_simple: true,
  macro_targets: null,
}

interface ServerState {
  profile: ApiProfile
  currentPlan: ApiWeeklyPlan | null
  orders: Record<string, ApiOrderStatusResponse & { total_vnd: number; pay_code: string }>
  ratings: Array<{ recipe_id: string; stars: number; comment?: string; created_at: string }>
  taste: ApiTasteProfile
  wallet: ApiWallet
}

const g = globalThis as typeof globalThis & { __savoryServerState?: ServerState }

export function getServerState(): ServerState {
  if (!g.__savoryServerState) {
    g.__savoryServerState = {
      profile: { ...defaultApiProfileFallback },
      currentPlan: null,
      orders: {},
      ratings: [],
      taste: {
        summary: 'Ưa món Việt nấu nhanh, thanh đạm, kiêng tuyệt đối tôm và đậu phộng.',
        liked_tags: ['Món Việt', 'Nồi chiên', 'Dưới 30 phút'],
        disliked_tags: ['Tôm', 'Đậu phộng'],
      },
      wallet: {
        week_start: '2026-11-30',
        budget_vnd: 600000,
        spent_vnd: 486000,
        remaining_vnd: 114000,
        savings_total_vnd: 420000,
      },
    }
  }
  return g.__savoryServerState
}
