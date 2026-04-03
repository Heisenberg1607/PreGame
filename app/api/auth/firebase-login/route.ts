import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getFirebaseAdmin } from '@/lib/firebase-admin'
import { applySessionCookie, signSessionToken } from '@/lib/auth'
import { VibeTag } from '@/lib/types'

export async function POST(request: Request) {
  let body: { idToken?: string; vibe?: VibeTag; name?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { idToken, vibe, name } = body
  if (!idToken) {
    return NextResponse.json({ error: 'idToken is required' }, { status: 400 })
  }

  // Verify Google session and extract uid
  let decoded: { uid: string; name?: string; email?: string }
  try {
    const firebaseAdmin = getFirebaseAdmin()
    const token = await firebaseAdmin.auth().verifyIdToken(idToken)
    decoded = { uid: token.uid, name: token.name ?? undefined, email: token.email ?? undefined }
  } catch {
    return NextResponse.json({ error: 'Invalid or expired idToken' }, { status: 401 })
  }

  const userName =
    name?.trim() ||
    decoded.name?.trim() ||
    decoded.email?.split('@')[0]?.trim() ||
    'Google User'

  // ── Returning user re-auth (no vibe provided) ─────────────────────────────
  if (!vibe) {
    const existing = await prisma.appUser.findUnique({
      where: { firebaseUid: decoded.uid },
    })
    if (!existing) {
      // New user — needs to complete onboarding (pick a vibe)
      return NextResponse.json({ isNewUser: true }, { status: 404 })
    }
    // Update name in case it changed in Google, keep existing vibe
    const updated = await prisma.appUser.update({
      where: { id: existing.id },
      data: { name: userName },
    })
    const token = await signSessionToken(updated.id)
    const res = NextResponse.json(
      {
        id: updated.id,
        name: updated.name,
        vibe: updated.vibe,
        createdAt: updated.createdAt.toISOString(),
        isNewUser: false,
      },
      { status: 200 },
    )
    applySessionCookie(res, token)
    return res
  }

  // ── New user completing onboarding (vibe provided) ────────────────────────
  const user = await prisma.appUser.upsert({
    where: { firebaseUid: decoded.uid },
    update: { name: userName, vibe },
    create: { firebaseUid: decoded.uid, name: userName, vibe },
  })

  const token = await signSessionToken(user.id)
  const res = NextResponse.json(
    {
      id: user.id,
      name: user.name,
      vibe: user.vibe,
      createdAt: user.createdAt.toISOString(),
      isNewUser: false,
    },
    { status: 200 },
  )
  applySessionCookie(res, token)
  return res
}

