import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'
import type { ApiOrderCreateResponse, ApiStoreId } from '@/lib/api/contracts'

const randomCode = () =>
  'SV' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { plan_id?: string; store?: ApiStoreId; total_vnd?: number }
    const total = body.total_vnd ?? 486000
    const orderId = `DH${Date.now().toString(36).toUpperCase().slice(-6)}`
    const payCode = randomCode()

    // TODO(Dũng): Build real SePay VietQR image URL using `SEPAY_BANK_CODE` & `SEPAY_BANK_ACCOUNT`.
    const bankCode = process.env.SEPAY_BANK_CODE || 'MB'
    const bankAcc = process.env.SEPAY_BANK_ACCOUNT || '0987654321'
    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(bankAcc)}&bank=${encodeURIComponent(bankCode)}&amount=${total}&des=${encodeURIComponent(payCode)}`

    const state = getServerState()
    state.orders[orderId] = {
      order_id: orderId,
      status: 'pending',
      total_vnd: total,
      pay_code: payCode,
    }

    const res: ApiOrderCreateResponse = {
      order_id: orderId,
      total_vnd: total,
      pay_code: payCode,
      qr_url: qrUrl,
    }
    return NextResponse.json(res)
  } catch {
    return NextResponse.json(
      { error: { code: 'ORDER_CREATE_FAILED', message: 'Không thể tạo đơn thanh toán VietQR.' } },
      { status: 500 },
    )
  }
}
