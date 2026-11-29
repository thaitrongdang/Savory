import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'

/**
 * SePay VietQR webhook handler (PROJECT.md §6.3).
 * TODO(Dũng): Verify `Authorization: Apikey ${process.env.SEPAY_API_KEY}` and persist idempotently by `sepay_txn_id`.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      content?: string
      transferAmount?: number
      order_id?: string
      pay_code?: string
    }
    const state = getServerState()
    const content = (body.content ?? body.pay_code ?? '').toUpperCase()

    const matched = body.order_id
      ? state.orders[body.order_id]
      : Object.values(state.orders).find((o) => content.includes(o.pay_code))

    if (matched && matched.status === 'pending') {
      matched.status = 'paid'
      matched.paid_at = new Date().toISOString()
      state.wallet.spent_vnd = matched.total_vnd
      state.wallet.remaining_vnd = Math.max(0, state.wallet.budget_vnd - state.wallet.spent_vnd)
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json(
      { error: { code: 'WEBHOOK_ERROR', message: 'Payload webhook SePay không hợp lệ.' } },
      { status: 400 },
    )
  }
}
