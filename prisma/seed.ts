/**
 * Seed script — populates the database with 8 mock hosts + events.
 *
 * Every Host is first created as an AppUser (matching the production model).
 * The Host record is then linked to that AppUser via userId.
 *
 * Run with:  npm run db:seed
 */

import { PrismaClient, VibeTag, EventStatus, EntryType } from '@prisma/client'

const prisma = new PrismaClient()

const BASE_LAT = 33.8834
const BASE_LNG = -117.8834

function t(minsAgo: number): Date {
  return new Date(Date.now() - minsAgo * 60_000)
}

// ── AppUser + Host definitions ────────────────────────────────────────────────

const MOCK_USERS = [
  { key: 'jake',   name: 'Jake M.',     vibe: 'frat'   as VibeTag, emoji: '👑', bio: "Throws the best parties near campus. If Jake's hosting, just go.",            hostedCount: 24 },
  { key: 'mia',    name: 'Mia R.',      vibe: 'bar'    as VibeTag, emoji: '🍸', bio: 'Former bartender turned bar-crawl queen. Her picks are always elite.',         hostedCount: 18 },
  { key: 'rex',    name: 'DJ Rex',      vibe: 'music'  as VibeTag, emoji: '🎧', bio: 'Resident DJ at three venues. No playlists — live sets only.',                  hostedCount: 31 },
  { key: 'tyler',  name: 'Tyler B.',    vibe: 'frat'   as VibeTag, emoji: '🏆', bio: "Frat legend, four years on the row. Knows every door that's open.",            hostedCount: 12 },
  { key: 'priya',  name: 'Priya K.',    vibe: 'chill'  as VibeTag, emoji: '✨', bio: 'Small group, big vibes. Hand-picked guest list every time.',                   hostedCount:  8 },
  { key: 'sigma',  name: 'Sigma Delta', vibe: 'frat'   as VibeTag, emoji: '🏠', bio: 'Official chapter account. Biggest nights on campus, guaranteed.',              hostedCount: 47 },
  { key: 'alexis', name: 'Alexis T.',   vibe: 'social' as VibeTag, emoji: '🌟', bio: 'Professional connector. Everyone worth knowing will be in that room.',          hostedCount: 22 },
  { key: 'maya',   name: 'Maya S.',     vibe: 'chill'  as VibeTag, emoji: '🌙', bio: 'Cozy and intentional. She curates the guest list like a playlist.',             hostedCount:  6 },
] as const

// ── Event definitions ─────────────────────────────────────────────────────────

type SeedEvent = {
  title: string
  vibe: VibeTag
  lat: number; lng: number
  minsAgo: number
  attendeeCount: number
  status: EventStatus
  entryType: EntryType
  distance: number
  description: string
  hostKey: typeof MOCK_USERS[number]['key']
}

const EVENTS: SeedEvent[] = [
  { title: 'CSUF House Party',       vibe: 'frat',   lat: BASE_LAT+0.009, lng: BASE_LNG+0.013, minsAgo:  65, attendeeCount:  87, status: 'peak',        entryType: 'open',    distance: 0.3, hostKey: 'jake',   description: "Big house party near campus. Bring your crew — it's absolutely packed right now." },
  { title: 'Bar Night Downtown',      vibe: 'bar',    lat: BASE_LAT-0.006, lng: BASE_LNG+0.019, minsAgo:  30, attendeeCount:  46, status: 'getting_lit', entryType: 'open',    distance: 0.8, hostKey: 'mia',    description: 'Hit the bars downtown with the squad. Drink specials all night long.' },
  { title: 'Rooftop DJ Set',          vibe: 'music',  lat: BASE_LAT+0.016, lng: BASE_LNG-0.009, minsAgo: -25, attendeeCount:  24, status: 'starting',    entryType: 'request', distance: 1.2, hostKey: 'rex',    description: 'Rooftop party with a live DJ and insane city views. Limited spots — get there early.' },
  { title: 'Frat Row Kickback',       vibe: 'frat',   lat: BASE_LAT+0.003, lng: BASE_LNG-0.016, minsAgo:  95, attendeeCount:  10, status: 'dying',       entryType: 'open',    distance: 1.5, hostKey: 'tyler',  description: "Winding down but still going. Come through if you're in the area." },
  { title: "Pregame at Jake's",       vibe: 'chill',  lat: BASE_LAT-0.011, lng: BASE_LNG-0.006, minsAgo:  20, attendeeCount:  18, status: 'getting_lit', entryType: 'invite',  distance: 0.5, hostKey: 'priya',  description: 'Low-key pregame before hitting the bars. Good music, good people, great vibes.' },
  { title: 'Sigma Block Party',       vibe: 'frat',   lat: BASE_LAT+0.013, lng: BASE_LNG+0.006, minsAgo:  50, attendeeCount: 134, status: 'peak',        entryType: 'open',    distance: 0.6, hostKey: 'sigma',  description: 'The biggest party of the night. You already know the spot.' },
  { title: 'Social Mixer @ The Loft', vibe: 'social', lat: BASE_LAT-0.009, lng: BASE_LNG+0.011, minsAgo: -10, attendeeCount:  31, status: 'starting',    entryType: 'request', distance: 0.9, hostKey: 'alexis', description: 'Meet new people, good music, free drinks for the first hour. Dress to impress.' },
  { title: 'Apt 4B Kickback',         vibe: 'chill',  lat: BASE_LAT+0.007, lng: BASE_LNG-0.021, minsAgo:  15, attendeeCount:  14, status: 'getting_lit', entryType: 'invite',  distance: 1.8, hostKey: 'maya',   description: 'Cozy apartment hang. Small group, good vibes only. Text before showing.' },
]

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding database…')

  await prisma.event.deleteMany()
  await prisma.host.deleteMany()
  await prisma.appUser.deleteMany()
  console.log('  ✓ Cleared existing records')

  // Step 1: Create an AppUser for each mock host, then link a Host to that user.
  // This mirrors exactly what happens in production when a real user hosts their first event.
  const hostMap = new Map<string, { id: string }>()

  for (const u of MOCK_USERS) {
    const appUser = await prisma.appUser.create({
      data: { name: u.name, vibe: u.vibe },
    })
    const host = await prisma.host.create({
      data: {
        userId: appUser.id,
        emoji: u.emoji,
        bio: u.bio,
        hostedCount: u.hostedCount,
      },
    })
    hostMap.set(u.key, host)
  }
  console.log(`  ✓ Created ${MOCK_USERS.length} app_users + ${MOCK_USERS.length} hosts`)

  // Step 2: Create events linked to their host
  for (const e of EVENTS) {
    const host = hostMap.get(e.hostKey)!
    await prisma.event.create({
      data: {
        title: e.title,
        vibe: e.vibe,
        lat: e.lat,
        lng: e.lng,
        startTime: t(e.minsAgo),
        attendeeCount: e.attendeeCount,
        status: e.status,
        entryType: e.entryType,
        distance: e.distance,
        description: e.description,
        hostId: host.id,
      },
    })
  }
  console.log(`  ✓ Created ${EVENTS.length} events`)
  console.log('🎉 Seed complete')
}

main()
  .catch((e) => { console.error('Seed failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
