'use client'

import { useState } from 'react'
import { NightEvent, UserProfile, VIBE_CONFIG, STATUS_CONFIG, ENTRY_CONFIG, nameToColor } from '@/lib/types'
import { apiFetch } from '@/lib/api-fetch'

interface Props {
  event: NightEvent
  user: UserProfile | null
  onClose: () => void
  onDeleted: (id: string) => void
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function formatDate(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 60_000
  if (diff < -60) return `Starts at ${formatTime(iso)}`
  if (diff < 0) return `Starting soon · ${formatTime(iso)}`
  if (diff < 60) return `Started ${Math.floor(diff)}m ago`
  return `Started ${Math.floor(diff / 60)}h ago`
}

export default function EventDetail({ event, user, onClose, onDeleted }: Props) {
  const [joined, setJoined] = useState(false)
  const [requested, setRequested] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const isHost = !!user?.id && user.id === event.hostUserId

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await apiFetch(`/api/events/${event.id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error('Failed to delete')
      onDeleted(event.id)
      onClose()
    } catch {
      setDeleteError('Could not delete. Try again.')
      setDeleting(false)
    }
  }

  const vibe = VIBE_CONFIG[event.vibe]
  const status = STATUS_CONFIG[event.status]
  const entry = ENTRY_CONFIG[event.entryType]
  const isHot = event.status === 'peak' || event.status === 'getting-lit'

  function handleAction() {
    if (event.entryType === 'open') setJoined(true)
    else setRequested(true)
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 animate-fade-overlay z-30"
        style={{ backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="absolute inset-x-0 bottom-0 z-40 animate-slide-up">
        <div
          className="glass-strong rounded-t-3xl overflow-hidden"
          style={{ maxHeight: '85vh' }}
        >
          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: 'calc(85vh - 20px)' }}>
            <div className="px-6 pt-4 pb-10">
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div className="flex-1 pr-4">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-2 ${vibe.pill}`}>
                    {vibe.emoji} {vibe.label}
                  </span>
                  <h2 className="text-2xl font-black text-white leading-tight">{event.title}</h2>
                </div>
                <button
                  onClick={onClose}
                  className="w-9 h-9 rounded-full glass flex items-center justify-center text-white/40 hover:text-white transition-colors flex-shrink-0 mt-1"
                >
                  ✕
                </button>
              </div>

              {/* Status bar */}
              <div
                className="rounded-2xl p-4 mb-5 flex items-center justify-between"
                style={{ background: `${vibe.color}12`, border: `1px solid ${vibe.color}30` }}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {isHot && (
                      <span
                        className="w-2 h-2 rounded-full status-pulse"
                        style={{ background: status.color }}
                      />
                    )}
                    <span className="font-bold text-white" style={{ color: status.color }}>
                      {status.emoji} {status.label}
                    </span>
                  </div>
                  <p className="text-xs text-white/40">{formatDate(event.startTime)}</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-white">{event.attendeeCount}</p>
                  <p className="text-xs text-white/40">people there</p>
                </div>
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs text-white/30 font-medium uppercase tracking-wide mb-1">Distance</p>
                  <p className="text-white font-bold text-lg">
                    {event.distance < 0.1 ? 'Here' : `${event.distance} mi`}
                  </p>
                  <p className="text-xs text-white/30 mt-0.5">approx. area</p>
                </div>
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs text-white/30 font-medium uppercase tracking-wide mb-1">Entry</p>
                  <p className={`font-bold text-lg ${entry.pill.includes('green') ? 'text-green-300' : entry.pill.includes('amber') ? 'text-amber-300' : 'text-red-300'}`}>
                    {entry.emoji} {entry.label}
                  </p>
                </div>
              </div>

              {/* Description */}
              {event.description && (
                <div className="glass rounded-2xl p-4 mb-6">
                  <p className="text-xs text-white/30 font-medium uppercase tracking-wide mb-2">Vibe Check</p>
                  <p className="text-white/70 text-[15px] leading-relaxed">{event.description}</p>
                </div>
              )}

              {/* Host card */}
              <div className="glass rounded-2xl p-4 mb-5">
                <p className="text-xs text-white/30 font-medium uppercase tracking-wide mb-3">
                  Hosted by
                </p>
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div
                    className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-xl font-black text-white shadow-lg"
                    style={{
                      background: nameToColor(event.host.name),
                      boxShadow: `0 4px 16px ${nameToColor(event.host.name)}40`,
                    }}
                  >
                    {event.host.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-bold text-white text-[15px]">{event.host.name}</p>
                      <span className="text-base leading-none">{event.host.emoji}</span>
                    </div>
                    <p className="text-white/40 text-xs leading-snug">{event.host.bio}</p>
                  </div>
                </div>
                {/* Hosted count badge */}
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5">
                  <span className="text-white/20 text-xs">🎉</span>
                  <span className="text-white/35 text-xs">
                    <span className="text-white/60 font-semibold">{event.host.hostedCount}</span> events hosted
                  </span>
                </div>
              </div>

              {/* Location note */}
              <div className="flex items-center gap-2 text-xs text-white/25 mb-6 px-1">
                <span>📍</span>
                <span>Exact location shared after joining · {event.distance} mi from you</span>
              </div>

              {/* CTA Button */}
              {isHost ? (
                <div
                  className="rounded-2xl p-4 text-center"
                  style={{ background: `${vibe.color}12`, border: `1px solid ${vibe.color}30` }}
                >
                  <p className="text-white/50 text-sm font-semibold">You&apos;re hosting this event</p>
                </div>
              ) : event.entryType === 'invite' ? (
                <div className="glass rounded-2xl p-4 text-center">
                  <p className="text-white/40 text-sm">🔴 Invite only — you need to know someone</p>
                </div>
              ) : joined || requested ? (
                <div
                  className="rounded-2xl p-4 text-center"
                  style={{ background: `${vibe.color}20`, border: `1px solid ${vibe.color}40` }}
                >
                  <p className="font-bold text-white">
                    {joined ? '🎉 You\'re in! See you there' : '✅ Request sent — you\'ll hear back soon'}
                  </p>
                </div>
              ) : (
                <button
                  onClick={handleAction}
                  className="w-full py-4 rounded-2xl font-bold text-white text-[15px] transition-all active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${vibe.color}, ${vibe.color}cc)`,
                    boxShadow: `0 8px 24px ${vibe.color}40`,
                  }}
                >
                  {event.entryType === 'open' ? '🚀 I\'m heading there' : '✉️ Request to Join'}
                </button>
              )}

              {/* Host-only: delete */}
              {isHost && (
                <div className="mt-4">
                  {confirmDelete ? (
                    <div className="glass rounded-2xl p-4">
                      <p className="text-white/70 text-sm font-semibold text-center mb-3">
                        Delete this event?
                      </p>
                      <p className="text-white/35 text-xs text-center mb-4">
                        This can&apos;t be undone. Everyone will lose access.
                      </p>
                      {deleteError && (
                        <p className="text-red-400/80 text-xs text-center mb-3">{deleteError}</p>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setConfirmDelete(false); setDeleteError(null) }}
                          disabled={deleting}
                          className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 text-sm font-semibold hover:text-white/70 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => void handleDelete()}
                          disabled={deleting}
                          className="flex-1 py-3 rounded-xl font-semibold text-sm text-white transition-all active:scale-95 disabled:opacity-50"
                          style={{ background: '#ef4444' }}
                        >
                          {deleting ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(true)}
                      className="w-full py-3 rounded-2xl text-red-400/70 text-sm font-semibold border border-red-400/15 hover:border-red-400/30 hover:text-red-400 transition-colors"
                    >
                      Delete event
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
