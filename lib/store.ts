import {
  Prisma,
  VibeTag as DbVibe,
  EventStatus as DbStatus,
  EntryType as DbEntry,
} from '@prisma/client'
import prisma from './prisma'
import { NightEvent, Host, EventStatus, VibeTag, EntryType, VIBE_CONFIG } from './types'

// ── Simulation throttle ───────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __nm_last_sim: number | undefined
  // eslint-disable-next-line no-var
  var __nm_sim_running: boolean | undefined
}

// ── Input type for createEvent ────────────────────────────────────────────────

export interface CreateEventInput {
  title: string
  vibe: VibeTag
  lat: number
  lng: number
  startTime: string
  entryType: EntryType
  description?: string
  /** The AppUser ID of the person creating the event */
  userId: string
}

// ── Prisma result type ────────────────────────────────────────────────────────

type DbEventWithHost = Prisma.EventGetPayload<{
  include: { host: { include: { user: true } } }
}>

// ── Mappers ───────────────────────────────────────────────────────────────────

function mapStatus(s: DbStatus): EventStatus {
  return s === 'getting_lit' ? 'getting-lit' : (s as EventStatus)
}

function mapEvent(e: DbEventWithHost): NightEvent {
  return {
    id: e.id,
    title: e.title,
    vibe: e.vibe as VibeTag,
    lat: e.lat,
    lng: e.lng,
    startTime: e.startTime.toISOString(),
    attendeeCount: e.attendeeCount,
    status: mapStatus(e.status),
    entryType: e.entryType as EntryType,
    distance: e.distance,
    description: e.description ?? undefined,
    hostUserId: e.host.user.id,
    host: {
      name: e.host.user.name,
      emoji: e.host.emoji,
      bio: e.host.bio,
      hostedCount: e.host.hostedCount,
    } satisfies Host,
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function getEvents(): Promise<NightEvent[]> {
  const rows = await prisma.event.findMany({
    include: { host: { include: { user: true } } },
    orderBy: [{ attendeeCount: 'desc' }, { createdAt: 'desc' }],
  })
  return rows.map(mapEvent)
}

export async function getEvent(id: string): Promise<NightEvent | undefined> {
  const row = await prisma.event.findUnique({
    where: { id },
    include: { host: { include: { user: true } } },
  })
  return row ? mapEvent(row) : undefined
}

export async function createEvent(data: CreateEventInput): Promise<NightEvent> {
  // Fetch the AppUser to get their vibe (for the emoji on the host profile)
  const appUser = await prisma.appUser.findUniqueOrThrow({
    where: { id: data.userId },
  })

  // Upsert the Host: create on first event, increment hostedCount on subsequent ones.
  // This is what makes every Host an AppUser — they share the same userId FK.
  const host = await prisma.host.upsert({
    where: { userId: data.userId },
    update: { hostedCount: { increment: 1 } },
    create: {
      userId: data.userId,
      emoji: VIBE_CONFIG[appUser.vibe as VibeTag].emoji,
      bio: 'Just dropped this pin 📍',
      hostedCount: 1,
    },
  })

  const row = await prisma.event.create({
    data: {
      title: data.title,
      vibe: data.vibe as DbVibe,
      lat: data.lat,
      lng: data.lng,
      startTime: new Date(data.startTime),
      attendeeCount: 1,
      status: 'starting' satisfies DbStatus,
      entryType: data.entryType as DbEntry,
      distance: parseFloat((Math.random() * 2.5 + 0.1).toFixed(1)),
      description: data.description,
      hostId: host.id,
    },
    include: { host: { include: { user: true } } },
  })

  return mapEvent(row)
}

/**
 * Delete an event. Returns false if the event doesn't exist or the caller
 * is not the host — never throws for those cases.
 */
export async function deleteEvent(
  eventId: string,
  requestingUserId: string
): Promise<{ ok: boolean; reason?: string }> {
  const row = await prisma.event.findUnique({
    where: { id: eventId },
    include: { host: { select: { userId: true } } },
  })
  if (!row) return { ok: false, reason: 'not_found' }
  if (row.host.userId !== requestingUserId) return { ok: false, reason: 'forbidden' }
  await prisma.event.delete({ where: { id: eventId } })
  return { ok: true }
}

/**
 * Persist a new user profile to the database.
 * Called once — right after onboarding completes.
 */
export async function createUser(
  name: string,
  vibe: VibeTag
): Promise<{ id: string; name: string; vibe: VibeTag; createdAt: string }> {
  const user = await prisma.appUser.create({
    data: { name, vibe: vibe as DbVibe },
  })
  return {
    id: user.id,
    name: user.name,
    vibe: user.vibe as VibeTag,
    createdAt: user.createdAt.toISOString(),
  }
}

/**
 * Simulate live crowd activity — single CTE query (one connection, atomic).
 * Throttled to once every 4 s; skipped entirely if a run is already in-flight.
 */
export async function simulateUpdates(): Promise<void> {
  const now = Date.now()
  if (global.__nm_sim_running) return
  if (global.__nm_last_sim && now - global.__nm_last_sim < 4_000) return

  global.__nm_sim_running = true
  global.__nm_last_sim = now

  try {
    // One round-trip: update counts then derive status in the same CTE.
    await prisma.$executeRaw`
      WITH updated AS (
        UPDATE events
        SET
          attendee_count = GREATEST(1, attendee_count + (floor(random() * 9) - 3)::int),
          updated_at     = NOW()
        WHERE NOT (status = 'dying' AND attendee_count <= 2)
        RETURNING id, attendee_count
      )
      UPDATE events e
      SET
        status = CASE
                   WHEN u.attendee_count >= 80 THEN 'peak'::event_status
                   WHEN u.attendee_count >= 40 THEN 'getting_lit'::event_status
                   WHEN u.attendee_count >= 15 THEN 'starting'::event_status
                   ELSE                             'dying'::event_status
                 END,
        updated_at = NOW()
      FROM updated u
      WHERE e.id = u.id
    `
  } finally {
    global.__nm_sim_running = false
  }
}
