import { NextResponse } from 'next/server'
import { swapMeal } from '@/lib/ai'
import { getServerState } from '@/lib/api/serverStore'
import type { ApiProfile } from '@/lib/api/contracts'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      plan_id?: string
      day?: number
      meal?: 'breakfast' | 'lunch' | 'dinner'
      profile?: ApiProfile
    }
    const state = getServerState()
    if (!state.currentPlan) {
      return NextResponse.json(
        { error: { code: 'PLAN_NOT_FOUND', message: 'Chưa có thực đơn tuần để đổi món.' } },
        { status: 404 },
      )
    }
    const profile = body.profile ?? state.profile
    const updated = await swapMeal(state.currentPlan, body.day ?? 1, body.meal ?? 'lunch', profile)
    state.currentPlan = updated
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json(
      { error: { code: 'SWAP_FAILED', message: 'Không thể đổi món lúc này. Vui lòng thử lại.' } },
      { status: 500 },
    )
  }
}
