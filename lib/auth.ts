import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const SESSION_COOKIE = 'nm_session'

/** Access token lifetime (seconds) — 2 hours */
export const SESSION_TTL_SEC = 2 * 60 * 60

function getSecretKey(): Uint8Array {
  const raw = process.env.JWT_SECRET
  if (!raw || raw.length < 16) {
    throw new Error('JWT_SECRET must be set (min 16 characters)')
  }
  return new TextEncoder().encode(raw)
}

export async function signSessionToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SEC}s`)
    .sign(getSecretKey())
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey())
    const sub = payload.sub
    if (!sub || typeof sub !== 'string') return null
    return { userId: sub }
  } catch {
    return null
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const token = cookies().get(SESSION_COOKIE)?.value
  if (!token) return null
  const session = await verifySessionToken(token)
  return session?.userId ?? null
}

export function applySessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_TTL_SEC,
    path: '/',
  })
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  })
}
