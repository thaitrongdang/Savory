import { NextResponse } from 'next/server'
import { getRecipe } from '@/lib/ai'

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const url = new URL(req.url)
    const servings = Number(url.searchParams.get('servings') ?? '2')
    const recipe = await getRecipe(id, Number.isFinite(servings) && servings > 0 ? servings : 2)
    return NextResponse.json(recipe)
  } catch {
    return NextResponse.json(
      { error: { code: 'RECIPE_NOT_FOUND', message: 'Không tìm thấy công thức món ăn này.' } },
      { status: 404 },
    )
  }
}
