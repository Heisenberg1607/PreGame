'use client'

import { NightEvent, VIBE_CONFIG, STATUS_CONFIG, ENTRY_CONFIG, nameToColor } from '@/lib/types'

interface Props {
  event: NightEvent
  onSelect: (e: NightEvent) => void
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function formatDistance(mi: number) {
  return mi < 0.1 ? 'Right here' : `${mi.toFixed(1)} mi`
}

export default function EventCard({ event, onSelect }: Props) {
  const vibe = VIBE_CONFIG[event.vibe]
  const status = STATUS_CONFIG[event.status]
  const entry = ENTRY_CONFIG[event.entryType]

  const isHot = event.status === 'peak' || event.status === 'getting-lit'
  const isDying = event.status === 'dying'

  return (
    <button
      onClick={() => onSelect(event)}
      className="w-full text-left group transition-transform duration-150 active:scale-[0.98]"
    >
      <div
        className="relative rounded-2xl overflow-hidden glass transition-all duration-200 group-active:border-white/15"
        style={{ borderLeft: `3px solid ${vibe.color}` }}
      >
        {/* Hot glow effect */}
        {isHot && (
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{ background: `radial-gradient(circle at 20% 50%, ${vibe.color}, transparent 70%)` }}
          />
        )}

        <div className="px-4 py-4">
          {/* Top row: vibe tag + status */}
          <div className="flex items-center justify-between mb-3">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${vibe.pill}`}>
              {vibe.emoji} {vibe.label}
            </span>

            <div className="flex items-center gap-1.5">
              {isHot && (
                <span
                  className="w-1.5 h-1.5 rounded-full status-pulse"
                  style={{ background: status.color }}
                />
              )}
              <span className="text-xs font-semibold" style={{ color: status.color }}>
                {status.emoji} {status.label}
              </span>
            </div>
          </div>

          {/* Title */}
          <h2
            className={`text-[17px] font-bold leading-tight mb-3 ${
              isDying ? 'text-white/50' : 'text-white'
            }`}
          >
            {event.title}
          </h2>

          {/* Meta row */}
          <div className="flex items-center gap-3 text-xs text-white/40 font-medium mb-3">
            <span className="flex items-center gap-1">
              <span className="text-white/25">👥</span>
              <span className="text-white/60 font-bold">{event.attendeeCount}</span> people
            </span>
            <span className="text-white/15">·</span>
            <span className="flex items-center gap-1">
              <span className="text-white/25">📍</span>
              {formatDistance(event.distance)}
            </span>
            <span className="text-white/15">·</span>
            <span className="flex items-center gap-1">
              <span className="text-white/25">🕐</span>
              {formatTime(event.startTime)}
            </span>
          </div>

          {/* Host strip */}
          <div className="flex items-center gap-2.5 pt-3 mt-3 border-t border-white/[0.06]">
            <div
              className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-black text-white"
              style={{ background: nameToColor(event.host.name) }}
            >
              {event.host.name[0]}
            </div>
            <div className="flex-1 min-w-0 flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold text-white/55 flex-shrink-0">
                {event.host.name}
              </span>
              <span className="text-[10px] text-white/25 italic truncate">
                &ldquo;{event.host.bio}&rdquo;
              </span>
            </div>
          </div>

          {/* Bottom row: entry type + arrow */}
          <div className="flex items-center justify-between mt-3">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${entry.pill}`}>
              {entry.emoji} {entry.label}
            </span>
            <span className="text-white/20 text-sm group-hover:text-white/40 transition-colors">
              →
            </span>
          </div>
        </div>
      </div>
    </button>
  )
}
