'use client'

import { useState, FormEvent } from 'react'
import { VibeTag, EntryType, VIBE_CONFIG, ENTRY_CONFIG, UserProfile, nameToColor } from '@/lib/types'
import type { CreateEventInput } from '@/lib/store'
import { auth } from '@/lib/firebase-client'
import { apiFetch } from '@/lib/api-fetch'

interface Props {
  user: UserProfile
  onSuccess: () => void
  onCancel: () => void
}

// ── Location picker ───────────────────────────────────────────────────────────

type LocState =
  | { status: 'idle' }
  | { status: 'geo-loading' }
  | { status: 'address-input' }
  | { status: 'set'; lat: number; lng: number; label: string }

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { Accept: 'application/json' } },
    )
    const data = await res.json()
    return (
      data.display_name
        ?.split(',')
        .slice(0, 3)
        .join(', ') ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`
    )
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
  }
}

async function forwardGeocode(query: string): Promise<{ lat: number; lng: number; label: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
      { headers: { Accept: 'application/json' } },
    )
    const data = await res.json()
    if (!data.length) return null
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      label: data[0].display_name.split(',').slice(0, 3).join(', '),
    }
  } catch {
    return null
  }
}

interface LocationPickerProps {
  loc: LocState
  onChange: (loc: LocState) => void
}

function LocationPicker({ loc, onChange }: LocationPickerProps) {
  const [addressQuery, setAddressQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)

  function requestGeolocation() {
    setGeoError(null)
    onChange({ status: 'geo-loading' })

    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser')
      onChange({ status: 'idle' })
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        const label = await reverseGeocode(lat, lng)
        onChange({ status: 'set', lat, lng, label })
      },
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location access denied. Enter your address below.'
            : 'Could not get your location. Enter your address below.'
        setGeoError(msg)
        onChange({ status: 'address-input' })
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  async function handleAddressSearch() {
    if (!addressQuery.trim()) return
    setSearching(true)
    setSearchError(null)
    const result = await forwardGeocode(addressQuery)
    setSearching(false)
    if (!result) {
      setSearchError('Address not found. Try a more specific location.')
      return
    }
    onChange({ status: 'set', lat: result.lat, lng: result.lng, label: result.label })
  }

  // ── Location is confirmed ──
  if (loc.status === 'set') {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/3 px-4 py-3 flex items-start gap-3">
        <span className="text-xl mt-0.5">📍</span>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm leading-snug">{loc.label}</p>
          <p className="text-white/30 text-xs mt-0.5">Location confirmed</p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ status: 'idle' })}
          className="text-white/30 text-xs font-semibold hover:text-white/60 flex-shrink-0 mt-0.5"
        >
          Change
        </button>
      </div>
    )
  }

  // ── Waiting for GPS ──
  if (loc.status === 'geo-loading') {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/3 px-4 py-4 flex items-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-purple-400 border-t-transparent animate-spin flex-shrink-0" />
        <p className="text-white/50 text-sm">Getting your location…</p>
      </div>
    )
  }

  // ── Address input ──
  if (loc.status === 'address-input') {
    return (
      <div className="space-y-2">
        {geoError && (
          <p className="text-amber-300/70 text-xs leading-snug">{geoError}</p>
        )}
        <div className="flex gap-2">
          <input
            className="night-input flex-1"
            type="text"
            placeholder="Address or place name…"
            value={addressQuery}
            onChange={(e) => setAddressQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAddressSearch()}
            autoFocus
          />
          <button
            type="button"
            onClick={() => void handleAddressSearch()}
            disabled={searching || !addressQuery.trim()}
            className="px-4 rounded-xl font-bold text-white text-sm transition-all active:scale-95 disabled:opacity-40 flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)' }}
          >
            {searching ? '…' : 'Find'}
          </button>
        </div>
        {searchError && (
          <p className="text-red-300/80 text-xs">{searchError}</p>
        )}
        <button
          type="button"
          onClick={() => onChange({ status: 'idle' })}
          className="text-white/25 text-xs hover:text-white/45"
        >
          ← Back
        </button>
      </div>
    )
  }

  // ── Idle: show the two options ──
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={requestGeolocation}
        className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-white/8 bg-white/3 text-left hover:border-white/15 transition-colors active:scale-[0.98]"
      >
        <span className="text-xl">📍</span>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">Use my current location</p>
          <p className="text-white/30 text-xs mt-0.5">We'll ask for permission first</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChange({ status: 'address-input' })}
        className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-white/8 bg-white/3 text-left hover:border-white/15 transition-colors active:scale-[0.98]"
      >
        <span className="text-xl">🔍</span>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">Enter address or venue</p>
          <p className="text-white/30 text-xs mt-0.5">Search by address, bar name, campus…</p>
        </div>
      </button>
    </div>
  )
}

// ── Main form ─────────────────────────────────────────────────────────────────

export default function CreateEvent({ user, onSuccess, onCancel }: Props) {
  const [title, setTitle] = useState('')
  const [vibe, setVibe] = useState<VibeTag>('frat')
  const [entry, setEntry] = useState<EntryType>('open')
  const [time, setTime] = useState(() => {
    const d = new Date()
    d.setMinutes(0, 0, 0)
    return d.toTimeString().slice(0, 5)
  })
  const [description, setDescription] = useState('')
  const [loc, setLoc] = useState<LocState>({ status: 'idle' })
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    if (loc.status !== 'set') {
      setSubmitError('Pick a location for your event first.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    const [h, m] = time.split(':').map(Number)
    const startTime = new Date()
    startTime.setHours(h, m, 0, 0)

    const payload: CreateEventInput = {
      title: title.trim(),
      vibe,
      entryType: entry,
      startTime: startTime.toISOString(),
      lat: loc.lat,
      lng: loc.lng,
      description: description.trim() || undefined,
      userId: user.id!,
    }

    try {
      const post = () =>
        apiFetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      let res = await post()
      if (res.status === 401) {
        const current = auth.currentUser
        if (current) {
          const idToken = await current.getIdToken()
          await apiFetch('/api/auth/firebase-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken, vibe: user.vibe, name: user.name }),
          })
          res = await post()
        }
      }
      if (!res.ok) {
        const detail = await res.text().catch(() => '')
        throw new Error(detail || `Could not save (${res.status})`)
      }
      setDone(true)
      setTimeout(onSuccess, 1_200)
    } catch (err) {
      const isNetwork = err instanceof TypeError && err.message === 'Failed to fetch'
      setSubmitError(
        isNetwork
          ? 'Could not reach the server. Check your connection.'
          : err instanceof Error
            ? err.message
            : 'Something went wrong. Try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 px-8 text-center">
        <div className="text-6xl animate-bounce">🎉</div>
        <h2 className="text-2xl font-black text-white">Your pin is live!</h2>
        <p className="text-white/40">People nearby can see your event now.</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-5 pt-12 pb-5">
        <div>
          <h1 className="text-2xl font-black text-white">Drop a Pin</h1>
          <div className="flex items-center gap-2 mt-1">
            <div
              className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black text-white flex-shrink-0"
              style={{ background: nameToColor(user.name) }}
            >
              {user.name[0].toUpperCase()}
            </div>
            <p className="text-white/30 text-xs">
              Posting as <span className="text-white/55 font-semibold">{user.name}</span>
            </p>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="w-9 h-9 glass rounded-full flex items-center justify-center text-white/40 hover:text-white transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 pb-8">
        {/* Title */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-2">
            What&apos;s it called?
          </label>
          <input
            className="night-input"
            type="text"
            placeholder="e.g. CSUF House Party, Bar Night…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            required
          />
        </div>

        {/* Location */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-3">
            Location
          </label>
          <LocationPicker loc={loc} onChange={setLoc} />
        </div>

        {/* Vibe */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-3">
            Vibe
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.entries(VIBE_CONFIG) as [VibeTag, typeof VIBE_CONFIG[VibeTag]][]).map(
              ([id, cfg]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVibe(id)}
                  className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-sm font-semibold transition-all duration-150 ${
                    vibe === id ? 'text-white' : 'border-white/8 text-white/40 bg-transparent'
                  }`}
                  style={
                    vibe === id
                      ? { background: `${cfg.color}20`, borderColor: `${cfg.color}50`, color: cfg.color }
                      : {}
                  }
                >
                  <span className="text-lg">{cfg.emoji}</span>
                  <span>{cfg.label}</span>
                </button>
              ),
            )}
          </div>
        </div>

        {/* Time */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-2">
            Start time
          </label>
          <input
            className="night-input"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          />
        </div>

        {/* Entry type */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-3">
            Who can come?
          </label>
          <div className="flex gap-2">
            {(Object.entries(ENTRY_CONFIG) as [EntryType, typeof ENTRY_CONFIG[EntryType]][]).map(
              ([id, cfg]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEntry(id)}
                  className={`flex-1 py-3 rounded-xl border text-xs font-bold transition-all duration-150 ${
                    entry === id ? 'text-white' : 'border-white/8 text-white/30'
                  }`}
                  style={
                    entry === id
                      ? { background: `${cfg.color}18`, borderColor: `${cfg.color}50`, color: cfg.color }
                      : {}
                  }
                >
                  {cfg.emoji}
                  <br />
                  <span className="font-normal text-[10px] opacity-80 capitalize">
                    {id === 'request' ? 'Request' : id === 'invite' ? 'Invite only' : 'Open'}
                  </span>
                </button>
              ),
            )}
          </div>
        </div>

        {/* Description */}
        <div className="mb-8">
          <label className="block text-xs font-bold uppercase tracking-widest text-white/30 mb-2">
            Vibe check <span className="normal-case text-white/20">(optional)</span>
          </label>
          <textarea
            className="night-input resize-none"
            rows={3}
            placeholder="What's the scene like? Dress code? What to expect…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
          />
        </div>

        {submitError && (
          <p className="mb-4 text-sm text-red-400/90 font-medium leading-snug">{submitError}</p>
        )}

        <button
          type="submit"
          disabled={submitting || !title.trim() || loc.status !== 'set'}
          className="w-full py-4 rounded-2xl font-bold text-white text-[15px] transition-all active:scale-95 disabled:opacity-40 disabled:scale-100"
          style={{
            background: 'linear-gradient(135deg, #a855f7, #ec4899, #f97316)',
            boxShadow: submitting ? 'none' : '0 8px 24px rgba(168,85,247,0.35)',
          }}
        >
          {submitting ? '📡 Dropping pin…' : '📍 Drop the Pin'}
        </button>

        <p className="text-center text-white/20 text-xs mt-4">
          Exact address won&apos;t be shown publicly
        </p>
      </form>
    </div>
  )
}
