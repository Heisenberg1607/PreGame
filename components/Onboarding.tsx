'use client'

import { useState, useEffect } from 'react'
import { VibeTag, UserProfile, VIBE_CONFIG, nameToColor } from '@/lib/types'
import { apiFetch } from '@/lib/api-fetch'
import { auth, googleProvider } from '@/lib/firebase-client'
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth'

const PERSONAS: {
  vibe: VibeTag
  label: string
  desc: string
}[] = [
  { vibe: 'frat',   label: 'Party animal',      desc: "You show up where it's packed. First in, last out." },
  { vibe: 'bar',    label: 'Bar hopper',         desc: 'Crawling bar to bar, drink in hand, vibe on point.' },
  { vibe: 'music',  label: 'Music head',         desc: "You're there for the DJ, not the crowd." },
  { vibe: 'chill',  label: 'Laid back',          desc: 'Good convo and real people over a loud room.' },
  { vibe: 'social', label: 'Social butterfly',   desc: 'You know everyone in the room within 20 minutes.' },
]

type Step = 'google' | 'checking' | 'vibe'

interface Props {
  onComplete: (profile: UserProfile) => void
}

export default function Onboarding({ onComplete }: Props) {
  const [step, setStep] = useState<Step>('google')
  const [name, setName] = useState('')
  const [idToken, setIdToken] = useState<string | null>(null)
  const [vibe, setVibe] = useState<VibeTag | null>(null)
  const [exiting, setExiting] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  /** After Google auth, check if this user already has an account. */
  async function checkUser(token: string, displayName: string) {
    setStep('checking')
    setAuthError(null)
    try {
      const res = await apiFetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token, name: displayName }),
      })

      if (res.ok) {
        // Returning user — session issued, go straight to app
        const dbUser = await res.json()
        setExiting(true)
        setTimeout(() => {
          onComplete({
            id: dbUser.id,
            name: dbUser.name,
            vibe: dbUser.vibe,
            createdAt: dbUser.createdAt ?? new Date().toISOString(),
          })
        }, 450)
        return
      }

      if (res.status === 404) {
        // New user — needs to pick a vibe
        setStep('vibe')
        return
      }

      const detail = await res.json().catch(() => null)
      throw new Error(detail?.error ?? `Auth check failed (${res.status})`)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to verify account')
      setStep('google')
    }
  }

  // If Firebase already has a session (e.g. page reload after partial signup), check the user.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setIdToken(null)
        setName('')
        setVibe(null)
        setStep('google')
        return
      }

      const token = await user.getIdToken()
      const display = (user.displayName ?? user.email ?? 'Google User').trim()
      const first = display.split(' ')[0] || display
      setIdToken(token)
      setName(first)
      await checkUser(token, first)
    })
    return () => unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleGoogleSignIn() {
    setAuthBusy(true)
    setAuthError(null)
    try {
      const res = await signInWithPopup(auth, googleProvider)
      const display = (res.user.displayName ?? res.user.email ?? 'Google User').trim()
      const first = display.split(' ')[0] || display
      const token = await res.user.getIdToken()
      setName(first)
      setIdToken(token)
      await checkUser(token, first)
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Google sign-in failed')
    } finally {
      setAuthBusy(false)
    }
  }

  async function finish() {
    if (!idToken || !vibe) return
    setExiting(true)
    setAuthError(null)

    try {
      const res = await apiFetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, vibe, name }),
      })
      if (!res.ok) {
        const detail = await res.json().catch(() => null)
        throw new Error(detail?.error ?? `Auth failed (${res.status})`)
      }
      const dbUser = await res.json()

      setTimeout(() => {
        onComplete({
          id: dbUser.id,
          name: dbUser.name,
          vibe,
          createdAt: dbUser.createdAt ?? new Date().toISOString(),
        })
      }, 450)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to continue')
      setExiting(false)
    }
  }

  const avatarColor = nameToColor(name || 'A')
  const selectedVibe = vibe ? VIBE_CONFIG[vibe] : null

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#050508] flex flex-col items-center justify-center px-8 transition-opacity duration-500 ${exiting ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* ── Google Auth ── */}
      {step === 'google' && (
        <div className="w-full max-w-xs flex flex-col items-center text-center animate-fade-overlay">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none"
            style={{ background: 'radial-gradient(circle, #a855f7, #ec4899)' }}
          />

          <div className="text-7xl mb-7 relative">🌙</div>

          <h1 className="text-5xl font-black tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent mb-3">
            PreGame
          </h1>
          <p className="text-white/45 text-lg font-medium mb-2">
            Find where the night is happening
          </p>
          <p className="text-white/20 text-sm mb-14">
            Real parties. Real people. Right now.
          </p>

          <button
            onClick={handleGoogleSignIn}
            disabled={authBusy}
            className="w-full py-4 rounded-2xl font-bold text-white text-lg transition-all active:scale-95 disabled:opacity-25 disabled:active:scale-100"
            style={{
              background: 'linear-gradient(135deg, #a855f7, #ec4899, #f97316)',
              boxShadow: '0 8px 36px rgba(168,85,247,0.45)',
            }}
          >
            {authBusy ? 'Connecting…' : 'Continue with Google'}
          </button>

          {authError && (
            <p className="mt-4 text-left w-full text-xs text-red-300/90 leading-snug">
              {authError}
            </p>
          )}
        </div>
      )}

      {/* ── Checking account ── */}
      {step === 'checking' && (
        <div className="flex flex-col items-center gap-4 animate-fade-overlay">
          <div className="text-4xl animate-bounce">🌙</div>
          <p className="text-white/60 text-sm font-medium">Checking your account…</p>
        </div>
      )}

      {/* ── Vibe (new users only) ── */}
      {step === 'vibe' && (
        <div className="w-full max-w-xs animate-fade-overlay">
          {/* Progress */}
          <div className="flex gap-2 mb-8 justify-center">
            <div className="h-1 w-10 rounded-full bg-purple-400" />
            <div className="h-1 w-10 rounded-full bg-purple-400" />
          </div>

          {/* User preview at top */}
          <div className="flex items-center gap-2.5 mb-6">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-black text-white text-sm flex-shrink-0"
              style={{ background: avatarColor }}
            >
              {name[0]?.toUpperCase() ?? 'G'}
            </div>
            <p className="text-white/50 text-sm">
              Hey <span className="text-white font-semibold">{name.trim()}</span>,
            </p>
          </div>

          <h2 className="text-3xl font-black text-white mb-1.5 leading-tight">
            What&apos;s your<br />vibe tonight?
          </h2>
          <p className="text-white/30 text-sm mb-6">
            We use this to surface the spots that match you
          </p>

          <div className="space-y-2 mb-7">
            {PERSONAS.map((p) => {
              const cfg = VIBE_CONFIG[p.vibe]
              const active = vibe === p.vibe
              return (
                <button
                  key={p.vibe}
                  onClick={() => setVibe(p.vibe)}
                  className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl border text-left transition-all duration-150 active:scale-[0.98]"
                  style={
                    active
                      ? { background: `${cfg.color}15`, borderColor: `${cfg.color}50` }
                      : { background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.06)' }
                  }
                >
                  <span className="text-2xl leading-none">{cfg.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p
                      className="font-bold text-sm leading-tight"
                      style={{ color: active ? cfg.color : 'rgba(255,255,255,0.65)' }}
                    >
                      {p.label}
                    </p>
                    <p className="text-white/28 text-xs mt-0.5 leading-snug">{p.desc}</p>
                  </div>
                  {active && (
                    <div
                      className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center"
                      style={{ background: cfg.color }}
                    >
                      <span className="text-white text-[10px] font-black">✓</span>
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          <button
            onClick={finish}
            disabled={!vibe}
            className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all active:scale-95 disabled:opacity-25"
            style={{
              background: selectedVibe
                ? `linear-gradient(135deg, ${selectedVibe.color}, ${selectedVibe.color}bb)`
                : 'linear-gradient(135deg, #a855f7, #ec4899, #f97316)',
              boxShadow: vibe ? `0 8px 28px ${selectedVibe?.color ?? '#a855f7'}40` : 'none',
            }}
          >
            Let&apos;s go 🚀
          </button>

          {authError && (
            <p className="mt-4 text-center text-xs text-red-300/90 leading-snug">
              {authError}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
