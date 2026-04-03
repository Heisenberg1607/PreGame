'use client'

import { useState, useMemo } from 'react'
import EventCard from './EventCard'
import { NightEvent, VibeTag, VIBE_CONFIG } from '@/lib/types'

interface Props {
  events: NightEvent[]
  onSelect: (e: NightEvent) => void
}

type Filter = 'all' | VibeTag

const FILTERS: { id: Filter; label: string; emoji: string }[] = [
  { id: 'all', label: 'All', emoji: '✦' },
  { id: 'frat', label: 'Frat', emoji: '🔥' },
  { id: 'bar', label: 'Bar', emoji: '🍾' },
  { id: 'music', label: 'Music', emoji: '🎧' },
  { id: 'chill', label: 'Chill', emoji: '🍻' },
  { id: 'social', label: 'Social', emoji: '🤝' },
]

function sortScore(e: NightEvent): number {
  const statusScore = { peak: 4, 'getting-lit': 3, starting: 2, dying: 0 }
  return statusScore[e.status] * 1000 + e.attendeeCount - e.distance * 10
}

export default function FeedView({ events, onSelect }: Props) {
  const [filter, setFilter] = useState<Filter>('all')

  const sorted = useMemo(() => {
    const filtered = filter === 'all' ? events : events.filter((e) => e.vibe === filter)
    return [...filtered].sort((a, b) => sortScore(b) - sortScore(a))
  }, [events, filter])

  const liveCount = events.filter(
    (e) => e.status === 'peak' || e.status === 'getting-lit'
  ).length

  return (
    <div className="h-full flex flex-col">
      {/* Live banner */}
      <div className="flex-shrink-0 px-5 mb-3">
        <div className="flex items-center gap-2 text-xs text-white/40">
          <span className="font-bold text-white/70">{events.length} events</span>
          nearby ·
          <span className="text-orange-400 font-semibold">{liveCount} 🔥 lit right now</span>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex-shrink-0 px-5 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id
            const vibeColor =
              f.id !== 'all' ? VIBE_CONFIG[f.id as VibeTag].color : '#a855f7'
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border ${
                  active
                    ? 'text-white border-white/20'
                    : 'text-white/30 border-white/5 hover:border-white/10'
                }`}
                style={
                  active
                    ? { background: `${vibeColor}22`, borderColor: `${vibeColor}55`, color: vibeColor }
                    : {}
                }
              >
                {f.emoji} {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Event list */}
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <span className="text-4xl">🌙</span>
            <p className="text-white/30 text-sm">Nothing in this vibe right now</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sorted.map((event) => (
              <EventCard key={event.id} event={event} onSelect={onSelect} />
            ))}
          </div>
        )}
        {/* Bottom padding for nav */}
        <div className="h-4" />
      </div>
    </div>
  )
}
