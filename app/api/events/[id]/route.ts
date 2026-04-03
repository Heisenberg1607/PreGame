import { NextResponse } from 'next/server'
import { getEvent, deleteEvent } from '@/lib/store'
import { getSessionUserId } from '@/lib/auth'

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const event = await getEvent(params.id)
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(event)
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await deleteEvent(params.id, userId)
  if (!result.ok) {
    const status = result.reason === 'not_found' ? 404 : 403
    return NextResponse.json({ error: result.reason }, { status })
  }
  return new NextResponse(null, { status: 204 })
}
