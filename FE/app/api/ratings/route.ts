import { NextResponse } from 'next/server'
import { updateTasteProfile } from '@/lib/ai'
import { getServerState } from '@/lib/api/serverStore'

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { recipe_id?: string; stars?: number; comment?: string; reasons?: string[] }
    if (!body.recipe_id || typeof body.stars !== 'number' || body.stars < 1 || body.stars > 5) {
      return NextResponse.json(
        { error: { code: 'INVALID_RATING', message: 'Đánh giá cần từ 1 đến 5 sao.' } },
        { status: 400 },
      )
    }
    const state = getServerState()
    state.ratings.push({
      recipe_id: body.recipe_id,
      stars: body.stars,
      comment: body.comment,
      created_at: new Date().toISOString(),
    })
    if (body.reasons?.length) {
      state.taste.disliked_tags = [...new Set([...state.taste.disliked_tags, ...body.reasons])]
    }
    await updateTasteProfile('demo-user')
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: { code: 'RATING_FAILED', message: 'Không thể lưu đánh giá lúc này.' } },
      { status: 500 },
    )
  }
}
