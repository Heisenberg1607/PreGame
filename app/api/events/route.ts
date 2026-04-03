import { NextResponse } from 'next/server'
import { getEvents, createEvent, simulateUpdates } from '@/lib/store'
import { CreateEventInput } from '@/lib/store'
import { getSessionUserId } from '@/lib/auth'

export async function GET() {
  await simulateUpdates()
  return NextResponse.json(await getEvents())
}

export async function POST(request: Request) {
  const userId = await getSessionUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await request.json()) as CreateEventInput
  const event = await createEvent({ ...body, userId })
  return NextResponse.json(event, { status: 201 })
}
