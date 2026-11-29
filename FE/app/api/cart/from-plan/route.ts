import { NextResponse } from 'next/server'
import { cartItems, stores } from '@/data/mock'
import type { ApiCart, ApiStoreId } from '@/lib/api/contracts'

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { plan_id?: string; store?: ApiStoreId }
    const store: ApiStoreId = body.store ?? 'bhx'
    const storeMeta = stores.find((s) => s.id === store) ?? stores[0]

    const items = cartItems.map((it) => {
      const price = it.prices[store] ?? it.prices.bhx
      return {
        ingredient_id: it.id,
        name: it.name,
        need_qty: 1,
        need_unit: it.quantityLabel,
        product_name: `${it.name} (${it.quantityLabel})`,
        pack_qty: 1,
        pack_unit: it.quantityLabel,
        packs: 1,
        unit_price_vnd: price,
        line_total_vnd: price,
        store,
        url: storeMeta.searchUrl.replace('{q}', encodeURIComponent(it.name)),
      }
    })

    const cart: ApiCart = {
      plan_id: body.plan_id ?? 'plan_demo',
      store,
      items,
      total_vnd: items.reduce((sum, x) => sum + x.line_total_vnd, 0),
    }

    return NextResponse.json(cart)
  } catch {
    return NextResponse.json(
      { error: { code: 'CART_BUILD_FAILED', message: 'Không thể tạo giỏ hàng siêu thị lúc này.' } },
      { status: 500 },
    )
  }
}
