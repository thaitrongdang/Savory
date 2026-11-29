import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { amount_vnd?: number }
    const amount = Number(body.amount_vnd ?? 0)
    const state = getServerState()

    if (!Number.isFinite(amount) || amount <= 0 || amount > state.wallet.remaining_vnd) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_TRANSFER_AMOUNT',
            message: 'Số tiền chuyển tiết kiệm phải lớn hơn 0 và không vượt quá khoản dư tuần.',
          },
        },
        { status: 400 },
      )
    }

    state.wallet.remaining_vnd -= amount
    state.wallet.savings_total_vnd += amount
    return NextResponse.json(state.wallet)
  } catch {
    return NextResponse.json(
      { error: { code: 'TRANSFER_FAILED', message: 'Không thể ghi nhận chuyển tiền tiết kiệm.' } },
      { status: 500 },
    )
  }
}
