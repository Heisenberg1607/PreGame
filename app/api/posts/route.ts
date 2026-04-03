import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSessionUserId } from '@/lib/auth'

// ── GET /api/posts — public, returns all posts newest first ──────────────────
export async function GET() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, vibe: true } },
      event: { select: { id: true, title: true, vibe: true } },
    },
    take: 100,
  })

  return NextResponse.json(
    posts.map((p) => ({
      id: p.id,
      imageUrl: p.imageUrl,
      caption: p.caption ?? undefined,
      eventId: p.eventId ?? undefined,
      eventTitle: p.event?.title ?? undefined,
      eventVibe: p.event?.vibe ?? undefined,
      userId: p.userId,
      userName: p.user.name,
      userVibe: p.user.vibe,
      createdAt: p.createdAt.toISOString(),
    })),
  )
}

// ── POST /api/posts — authenticated, create a new post ───────────────────────
export async function POST(request: Request) {
  const userId = await getSessionUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { imageUrl?: string; caption?: string; eventId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { imageUrl, caption, eventId } = body
  if (!imageUrl) {
    return NextResponse.json({ error: 'imageUrl is required' }, { status: 400 })
  }

  const post = await prisma.post.create({
    data: {
      imageUrl,
      caption: caption?.trim() || null,
      eventId: eventId || null,
      userId,
    },
    include: {
      user: { select: { id: true, name: true, vibe: true } },
      event: { select: { id: true, title: true, vibe: true } },
    },
  })

  return NextResponse.json(
    {
      id: post.id,
      imageUrl: post.imageUrl,
      caption: post.caption ?? undefined,
      eventId: post.eventId ?? undefined,
      eventTitle: post.event?.title ?? undefined,
      eventVibe: post.event?.vibe ?? undefined,
      userId: post.userId,
      userName: post.user.name,
      userVibe: post.user.vibe,
      createdAt: post.createdAt.toISOString(),
    },
    { status: 201 },
  )
}
