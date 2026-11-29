import { NextResponse } from 'next/server'
import { getServerState } from '@/lib/api/serverStore'

export async function GET() {
  const state = getServerState()
  return NextResponse.json(state.currentPlan)
}
