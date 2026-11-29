import { NextResponse } from 'next/server'
import { generateWeeklyPlan } from '@/lib/ai'
import { getServerState } from '@/lib/api/serverStore'
import type { ApiProfile } from '@/lib/api/contracts'

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { budget_vnd?: number; profile?: ApiProfile }
    const state = getServerState()
    const profile = body.profile ? { ...state.profile, ...body.profile } : state.profile
    state.profile = profile

    const budget = body.budget_vnd ?? profile.weekly_budget_vnd
    const plan = await generateWeeklyPlan('demo-user', profile, budget)
    state.currentPlan = plan
    state.wallet.budget_vnd = plan.budget_vnd
    state.wallet.spent_vnd = plan.est_cost_vnd
    state.wallet.remaining_vnd = Math.max(0, plan.budget_vnd - plan.est_cost_vnd)

    return NextResponse.json(plan)
  } catch {
    return NextResponse.json(
      { error: { code: 'PLAN_GENERATE_FAILED', message: 'Savory AI chưa thể tạo thực đơn lúc này. Vui lòng thử lại.' } },
      { status: 500 },
    )
  }
}
