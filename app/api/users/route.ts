import { NextResponse } from 'next/server'
import { createUser } from '@/lib/store'
import { VibeTag } from '@/lib/types'
import { applySessionCookie, signSessionToken } from '@/lib/auth'

export async function POST(request: Request) {
  const { name, vibe } = await request.json()
  if (!name?.trim() || !vibe) {
    return NextResponse.json({ error: 'name and vibe are required' }, { status: 400 })
  }
  const user = await createUser(name.trim(), vibe as VibeTag)
  const token = await signSessionToken(user.id)
  const res = NextResponse.json(user, { status: 201 })
  applySessionCookie(res, token)
  return res
}
