export type VibeTag = 'chill' | 'frat' | 'bar' | 'music' | 'social'
export type EventStatus = 'starting' | 'getting-lit' | 'peak' | 'dying'
export type EntryType = 'open' | 'request' | 'invite'

export interface Host {
  /** Sourced from the parent AppUser at the store layer */
  name: string
  /** single emoji that represents their personality */
  emoji: string
  /** one-liner bio shown on cards */
  bio: string
  /** number of events hosted so far */
  hostedCount: number
}

export interface UserProfile {
  /** DB id — set after onboarding syncs to Supabase; undefined for legacy localStorage entries */
  id?: string
  name: string
  vibe: VibeTag
  createdAt: string
}

/** Deterministic avatar color from any name string */
export function nameToColor(name: string): string {
  const palette = ['#a855f7', '#ec4899', '#f97316', '#06b6d4', '#22c55e', '#f59e0b', '#8b5cf6', '#14b8a6']
  return palette[(name.charCodeAt(0) || 65) % palette.length]
}

export interface NightEvent {
  id: string
  title: string
  vibe: VibeTag
  lat: number
  lng: number
  startTime: string
  attendeeCount: number
  status: EventStatus
  entryType: EntryType
  distance: number
  host: Host
  /** AppUser.id of whoever created this event — used to gate host-only actions */
  hostUserId: string
  description?: string
}

export const VIBE_CONFIG: Record<
  VibeTag,
  { label: string; emoji: string; color: string; bg: string; pill: string }
> = {
  chill: {
    label: 'Chill hangout',
    emoji: '🍻',
    color: '#06b6d4',
    bg: 'rgba(6,182,212,0.15)',
    pill: 'bg-cyan-400/10 text-cyan-300 border border-cyan-400/20',
  },
  frat: {
    label: 'Frat / house party',
    emoji: '🔥',
    color: '#f97316',
    bg: 'rgba(249,115,22,0.15)',
    pill: 'bg-orange-400/10 text-orange-300 border border-orange-400/20',
  },
  bar: {
    label: 'Bar night',
    emoji: '🍾',
    color: '#a855f7',
    bg: 'rgba(168,85,247,0.15)',
    pill: 'bg-purple-400/10 text-purple-300 border border-purple-400/20',
  },
  music: {
    label: 'Music / DJ',
    emoji: '🎧',
    color: '#ec4899',
    bg: 'rgba(236,72,153,0.15)',
    pill: 'bg-pink-400/10 text-pink-300 border border-pink-400/20',
  },
  social: {
    label: 'Social',
    emoji: '🤝',
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.15)',
    pill: 'bg-green-400/10 text-green-300 border border-green-400/20',
  },
}

export const STATUS_CONFIG: Record<
  EventStatus,
  { label: string; emoji: string; color: string }
> = {
  starting: { label: 'Starting', emoji: '🟢', color: '#22c55e' },
  'getting-lit': { label: 'Getting lit', emoji: '🔥', color: '#f97316' },
  peak: { label: 'Peak', emoji: '🔥🔥', color: '#ef4444' },
  dying: { label: 'Dying down', emoji: '💤', color: '#6b7280' },
}

export const ENTRY_CONFIG: Record<
  EntryType,
  { label: string; emoji: string; color: string; pill: string }
> = {
  open: {
    label: 'Open',
    emoji: '🟢',
    color: '#22c55e',
    pill: 'bg-green-400/10 text-green-300',
  },
  request: {
    label: 'Request to join',
    emoji: '🟡',
    color: '#f59e0b',
    pill: 'bg-amber-400/10 text-amber-300',
  },
  invite: {
    label: 'Invite only',
    emoji: '🔴',
    color: '#ef4444',
    pill: 'bg-red-400/10 text-red-300',
  },
}
