import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const state = getServerState()
  const order = state.orders[id]
  if (!order) {
    return NextResponse.json(
      { error: { code: 'ORDER_NOT_FOUND', message: 'Không tìm thấy đơn hàng.' } },
      { status: 404 },
    )
  }
  return NextResponse.json({
    order_id: order.order_id,
    status: order.status,
    paid_at: order.paid_at,
  })
}
