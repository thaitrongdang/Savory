import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'
import type { ApiProfile } from '@/lib/api/contracts'

export async function GET() {
  const state = getServerState()
  return NextResponse.json(state.profile)
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<ApiProfile>
    if (typeof body.weekly_budget_vnd === 'number' && body.weekly_budget_vnd < 100000) {
      return NextResponse.json(
        { error: { code: 'INVALID_BUDGET', message: 'Ngân sách tuần tối thiểu từ 100.000đ.' } },
        { status: 400 },
      )
    }
    const state = getServerState()
    state.profile = { ...state.profile, ...body }
    state.wallet.budget_vnd = state.profile.weekly_budget_vnd
    state.wallet.remaining_vnd = Math.max(0, state.wallet.budget_vnd - state.wallet.spent_vnd)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: { code: 'BAD_REQUEST', message: 'Dữ liệu hồ sơ không hợp lệ.' } },
      { status: 400 },
    )
  }
}
