'use client'

import dynamic from 'next/dynamic'
import { NightEvent } from '@/lib/types'

// Leaflet uses window/document — must be client-only
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full flex flex-col items-center justify-center gap-3 bg-[#07070f]">
      <div className="text-3xl animate-bounce">🌙</div>
      <p className="text-white/30 text-sm font-medium">Loading map…</p>
    </div>
  ),
})

interface Props {
  events: NightEvent[]
  onSelect: (e: NightEvent) => void
}

export default function MapView({ events, onSelect }: Props) {
  return (
    <div className="h-full relative overflow-hidden">
      <LeafletMap events={events} onSelect={onSelect} />

      {/* Spot count chip */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
        <div className="glass rounded-full px-4 py-1.5 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 status-pulse" />
          <span className="text-xs font-semibold text-white/60">
            {events.length} spots nearby
          </span>
        </div>
      </div>
    </div>
  )
}
