import { NextResponse } from 'next/server'
import { getSessionUserId, SESSION_TTL_SEC } from '@/lib/auth'

export async function GET() {
  const userId = await getSessionUserId()
  if (!userId) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
  return NextResponse.json({
    authenticated: true,
    userId,
    expiresInSec: SESSION_TTL_SEC,
  })
}
