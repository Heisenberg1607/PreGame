'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import FeedView from '@/components/FeedView'
import MapView from '@/components/MapView'
import CreateEvent from '@/components/CreateEvent'
import SocialFeed from '@/components/SocialFeed'
import BottomNav from '@/components/BottomNav'
import EventDetail from '@/components/EventDetail'
import Onboarding from '@/components/Onboarding'
import { NightEvent, UserProfile, nameToColor } from '@/lib/types'
import { apiFetch } from '@/lib/api-fetch'
import { auth } from '@/lib/firebase-client'
import { signOut } from 'firebase/auth'

type View = 'feed' | 'social' | 'map' | 'create'

const STORAGE_KEY = 'nightmap_user'

export default function Home() {
  const [view, setView] = useState<View>('feed')
  const [events, setEvents] = useState<NightEvent[]>([])
  const [selected, setSelected] = useState<NightEvent | null>(null)
  const [loading, setLoading] = useState(true)

  // User auth state — null = not set yet, undefined = no profile
  const [user, setUser] = useState<UserProfile | null | undefined>(undefined)
  /** True after a failed attempt to POST /api/users for a profile missing `id` */
  const [accountActivationFailed, setAccountActivationFailed] = useState(false)
  const activationRunRef = useRef(0)

  const syncUserToDb = useCallback(async (profile: UserProfile): Promise<boolean> => {
    if (profile.id) return true
    try {
      const res = await apiFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, vibe: profile.vibe }),
      })
      if (!res.ok) return false
      const dbUser = await res.json()
      const next: UserProfile = {
        ...profile,
        id: dbUser.id,
        createdAt: dbUser.createdAt ?? profile.createdAt,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setUser(next)
      return true
    } catch {
      return false
    }
  }, [])

  // Read profile from localStorage on first mount (client only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      setUser(raw ? (JSON.parse(raw) as UserProfile) : null)
    } catch {
      setUser(null)
    }
  }, [])

  // If onboarding saved a profile without a DB id (request failed), retry whenever we have name+vibe
  useEffect(() => {
    if (user === undefined || user === null || user.id) {
      setAccountActivationFailed(false)
      return
    }
    const runId = ++activationRunRef.current
    setAccountActivationFailed(false)
    void syncUserToDb(user).then((ok) => {
      if (runId !== activationRunRef.current) return
      if (!ok) setAccountActivationFailed(true)
    })
  }, [user, syncUserToDb])

  // Re-issue JWT cookie when the user id exists but the httpOnly session expired or is missing
  useEffect(() => {
    if (user === undefined || user === null || !user.id) return
    void (async () => {
      const session = await apiFetch('/api/auth/session')
      if (session.ok) return
      // Refresh via Firebase session, so JWT re-issue is tied to Google auth.
      const current = auth.currentUser
      if (!current) return
      const idToken = await current.getIdToken()
      await apiFetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, vibe: user.vibe, name: user.name }),
      })
    })()
  }, [user?.id, user?.name, user?.vibe])

  function handleOnboardingComplete(profile: UserProfile) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
    setUser(profile)
  }

  async function retryAccountActivation() {
    if (!user || user.id) return
    setAccountActivationFailed(false)
    const ok = await syncUserToDb(user)
    if (!ok) setAccountActivationFailed(true)
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore network errors on logout
    }

    try {
      await signOut(auth)
    } catch {
      // ignore client-side sign-out errors
    }

    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
    setView('feed')
  }

  const fetchEvents = useCallback(async () => {
    try {
      const res = await apiFetch('/api/events')
      if (res.ok) {
        const data: NightEvent[] = await res.json()
        setEvents(data)
        setSelected((prev) =>
          prev ? data.find((e) => e.id === prev.id) ?? prev : null
        )
      }
    } catch {
      // silently ignore network errors in MVP
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEvents()
    const interval = setInterval(fetchEvents, 5_000)
    return () => clearInterval(interval)
  }, [fetchEvents])

  const handleCreate = () => {
    fetchEvents()
    setView('feed')
  }

  // Still hydrating from localStorage — render nothing to avoid flash
  if (user === undefined) return null

  // Show onboarding for new users
  if (user === null) {
    return <Onboarding onComplete={handleOnboardingComplete} />
  }

  const avatarColor = nameToColor(user.name)

  return (
    <div className="h-screen bg-[#050508] text-white flex flex-col max-w-md mx-auto relative overflow-hidden">
      {/* ── Header ── */}
      {view !== 'create' && (
        <header className="flex-shrink-0 px-5 pt-12 pb-3 flex items-center justify-between">
          <div>
            <h1 className="text-[26px] font-black tracking-tight leading-none bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
              PreGame
            </h1>
            <p className="text-[11px] text-white/30 mt-0.5 font-medium tracking-wide uppercase">
              {view === 'map' ? '📍 Fullerton, CA' : view === 'social' ? '📸 Tonight\'s moments' : `Hey ${user.name} 👋`}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 glass rounded-full px-3 py-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 status-pulse" />
              <span className="text-[11px] text-white/50 font-semibold tracking-wide">LIVE</span>
            </div>
            {/* User avatar + auth menu */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 glass rounded-full pl-1 pr-3 py-1 hover:bg-white/10 transition-colors"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center font-black text-white text-xs flex-shrink-0 shadow-md"
                style={{ background: avatarColor, boxShadow: `0 2px 12px ${avatarColor}50` }}
              >
                {user.name[0].toUpperCase()}
              </div>
              <span className="text-[10px] uppercase tracking-wide text-white/40 font-semibold">
                Sign out
              </span>
            </button>
          </div>
        </header>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 overflow-hidden min-h-0">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="text-3xl animate-bounce">🌙</div>
            <p className="text-white/30 text-sm font-medium">Scanning the scene…</p>
          </div>
        ) : (
          <>
            {view === 'feed' && (
              <FeedView events={events} onSelect={setSelected} />
            )}
            {view === 'social' && (
              <SocialFeed user={user} />
            )}
            {view === 'map' && (
              <MapView events={events} onSelect={setSelected} />
            )}
            {view === 'create' && (
              user.id
                ? <CreateEvent user={user} onSuccess={handleCreate} onCancel={() => setView('feed')} />
                : accountActivationFailed
                  ? (
                    <div className="h-full flex flex-col items-center justify-center gap-4 px-8 text-center">
                      <span className="text-4xl">📡</span>
                      <p className="text-white font-bold">Couldn&apos;t activate hosting yet</p>
                      <p className="text-white/40 text-sm leading-relaxed">
                        Your profile isn&apos;t linked to the database (the first save may have failed). Check that the dev server is running and try again.
                      </p>
                      <button
                        type="button"
                        onClick={() => void retryAccountActivation()}
                        className="mt-2 px-6 py-3 rounded-2xl font-bold text-white text-sm"
                        style={{
                          background: 'linear-gradient(135deg, #a855f7, #ec4899)',
                          boxShadow: '0 8px 24px rgba(168,85,247,0.35)',
                        }}
                      >
                        Try again
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('feed')}
                        className="text-white/35 text-xs font-medium hover:text-white/55"
                      >
                        Back to feed
                      </button>
                    </div>
                  )
                  : (
                    <div className="h-full flex flex-col items-center justify-center gap-3 px-8 text-center">
                      <div className="text-4xl animate-pulse">🔗</div>
                      <p className="text-white font-bold">Linking your account…</p>
                      <p className="text-white/40 text-sm">One moment so you can host events.</p>
                    </div>
                  )
            )}
          </>
        )}
      </div>

      {/* ── Bottom nav ── */}
      {view !== 'create' && (
        <BottomNav current={view} onChange={setView} />
      )}

      {/* ── Event detail overlay ── */}
      {selected && (
        <EventDetail
          event={selected}
          user={user}
          onClose={() => setSelected(null)}
          onDeleted={(id) => {
            setEvents((prev) => prev.filter((e) => e.id !== id))
            setSelected(null)
          }}
        />
      )}
    </div>
  )
}
