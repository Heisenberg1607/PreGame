'use client'

import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { NightEvent, VIBE_CONFIG, STATUS_CONFIG } from '@/lib/types'

// Fix Leaflet's broken default icon paths in webpack/Next.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl

// ── Auto-fit bounds to all events on first load ──────────────────────────────

function AutoFit({ events }: { events: NightEvent[] }) {
  const map = useMap()
  const fitted = useRef(false)

  useEffect(() => {
    if (fitted.current || events.length === 0) return
    const bounds = L.latLngBounds(events.map((e) => [e.lat, e.lng] as [number, number]))
    map.fitBounds(bounds, { padding: [64, 64], maxZoom: 15 })
    fitted.current = true
  }, [events, map])

  return null
}

// ── Custom DivIcon marker ────────────────────────────────────────────────────

function markerSize(count: number): number {
  if (count >= 80) return 52
  if (count >= 40) return 44
  if (count >= 15) return 36
  return 28
}

function makeIcon(event: NightEvent): L.DivIcon {
  const vibe = VIBE_CONFIG[event.vibe]
  const isHot = event.status === 'peak' || event.status === 'getting-lit'
  const size = markerSize(event.attendeeCount)
  const count = event.attendeeCount > 99 ? '99+' : String(event.attendeeCount)
  const total = size + 12 // extra space for ring + badge

  const ringHtml = isHot
    ? `<div class="nm-ring" style="position:absolute;inset:-5px;border-radius:50%;border:2.5px solid ${vibe.color};pointer-events:none;"></div>`
    : ''

  const html = `
    <div style="position:relative;width:${total}px;height:${total}px;display:flex;align-items:center;justify-content:center;">
      ${ringHtml}
      <div style="
        width:${size}px;height:${size}px;
        background:${vibe.color};
        border-radius:50%;
        border:2px solid rgba(255,255,255,0.3);
        box-shadow:0 0 ${isHot ? 22 : 10}px ${vibe.color}70,0 4px 14px rgba(0,0,0,0.6);
        display:flex;align-items:center;justify-content:center;
        font-size:${Math.round(size * 0.42)}px;
        position:relative;
      ">
        ${vibe.emoji}
        <div style="
          position:absolute;top:-7px;right:-7px;
          background:#fff;color:#050508;
          font-size:8px;font-weight:900;font-family:system-ui,sans-serif;
          border-radius:10px;min-width:18px;height:18px;
          padding:0 3px;display:flex;align-items:center;justify-content:center;
          white-space:nowrap;
        ">${count}</div>
      </div>
    </div>
  `

  return L.divIcon({
    html,
    className: '',
    iconSize: [total, total],
    iconAnchor: [total / 2, total / 2],
    popupAnchor: [0, -(total / 2) - 4],
  })
}

// ── Component ────────────────────────────────────────────────────────────────

interface Props {
  events: NightEvent[]
  onSelect: (e: NightEvent) => void
}

const FALLBACK_CENTER: [number, number] = [33.8834, -117.8834]

export default function LeafletMap({ events, onSelect }: Props) {
  const center: [number, number] =
    events.length > 0 ? [events[0].lat, events[0].lng] : FALLBACK_CENTER

  return (
    <MapContainer
      center={center}
      zoom={14}
      style={{ width: '100%', height: '100%' }}
      zoomControl
    >
      {/* CartoDB Dark Matter — free, no API key */}
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank">CARTO</a>'
        subdomains="abcd"
        maxZoom={19}
      />

      <AutoFit events={events} />

      {events.map((event) => {
        const vibe = VIBE_CONFIG[event.vibe]
        const status = STATUS_CONFIG[event.status]

        return (
          <Marker
            key={event.id}
            position={[event.lat, event.lng]}
            icon={makeIcon(event)}
          >
            <Popup className="nm-popup" minWidth={200}>
              <div>
                <p className="nm-popup-title">{event.title}</p>
                <p className="nm-popup-sub">
                  {vibe.emoji} {vibe.label} &nbsp;·&nbsp; {status.emoji} {status.label}
                </p>
                <p className="nm-popup-meta">
                  👥 {event.attendeeCount} here &nbsp;·&nbsp; 📍 {event.distance}mi away
                </p>
                <p className="nm-popup-meta">🎤 {event.host.name}</p>
                <button
                  onClick={() => onSelect(event)}
                  className="nm-popup-btn"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </MapContainer>
  )
}
