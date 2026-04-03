import { NextResponse } from 'next/server'
import { simulateUpdates, getEvents } from '@/lib/store'

export async function POST() {
  await simulateUpdates()
  return NextResponse.json({ ok: true, events: await getEvents() })
}
