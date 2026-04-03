import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { applySessionCookie, signSessionToken } from '@/lib/auth'

/**
 * Issue a new session JWT for an existing AppUser (e.g. cookie expired but client still has user id).
 * Trusts client-supplied userId — acceptable for this demo; production apps use passwords or OAuth.
 */
export async function POST(request: Request) {
  let body: { userId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const userId = body.userId?.trim()
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 })
  }

  const user = await prisma.appUser.findUnique({ where: { id: userId } })
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const token = await signSessionToken(user.id)
  const res = NextResponse.json({ ok: true, userId: user.id })
  applySessionCookie(res, token)
  return res
}
