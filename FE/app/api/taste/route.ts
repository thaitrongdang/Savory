import { NextResponse } from 'next/server'
import { getTasteProfile } from '@/lib/ai'

export async function GET() {
  const taste = await getTasteProfile('demo-user')
  return NextResponse.json(taste)
}
