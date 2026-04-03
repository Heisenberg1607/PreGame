'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { apiFetch } from '@/lib/api-fetch'
import { VibeTag, UserProfile, nameToColor, VIBE_CONFIG } from '@/lib/types'

interface SocialPost {
  id: string
  imageUrl: string
  caption?: string
  eventId?: string
  eventTitle?: string
  eventVibe?: VibeTag
  userId: string
  userName: string
  userVibe: VibeTag
  createdAt: string
}

interface Props {
  user: UserProfile
}

// ── Relative time ──────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Create-post modal ─────────────────────────────────────────────────────

interface CreatePostProps {
  user: UserProfile
  onClose: () => void
  onPosted: (post: SocialPost) => void
}

function CreatePostModal({ user, onClose, onPosted }: CreatePostProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const storageConfigured =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_')

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setError(null)
  }

  async function handleSubmit() {
    if (!file && !preview) {
      setError('Pick a photo first')
      return
    }
    setUploading(true)
    setError(null)

    try {
      let imageUrl: string

      if (file) {
        const form = new FormData()
        form.append('file', file)
        const uploadRes = await apiFetch('/api/posts/upload', { method: 'POST', body: form })
        if (!uploadRes.ok) {
          const err = await uploadRes.json().catch(() => null)
          throw new Error(err?.error ?? 'Upload failed')
        }
        const { url } = await uploadRes.json()
        imageUrl = url
      } else {
        throw new Error('No file selected')
      }

      const postRes = await apiFetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, caption: caption.trim() || undefined }),
      })
      if (!postRes.ok) throw new Error('Failed to create post')
      const post: SocialPost = await postRes.json()
      onPosted(post)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end">
      <div className="bg-[#0e0e14] rounded-t-3xl px-5 pt-5 pb-10 max-h-[92vh] overflow-y-auto">
        {/* Handle */}
        <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-5" />

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-black text-xl">New post</h2>
          <button onClick={onClose} className="text-white/40 text-sm font-medium hover:text-white/70">
            Cancel
          </button>
        </div>

        {/* Image picker */}
        {preview ? (
          <div className="relative mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Preview"
              className="w-full aspect-square object-cover rounded-2xl"
            />
            <button
              onClick={() => { setPreview(null); setFile(null) }}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-white text-sm font-bold"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full aspect-square rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-3 mb-4 hover:border-white/20 transition-colors"
          >
            <span className="text-4xl">📷</span>
            <span className="text-white/40 text-sm font-medium">Tap to add a photo</span>
            {!storageConfigured && (
              <span className="text-orange-300/70 text-xs text-center px-4">
                Add SUPABASE_SERVICE_ROLE_KEY to .env to enable uploads
              </span>
            )}
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Caption */}
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a caption…"
          maxLength={200}
          rows={3}
          className="w-full bg-white/5 border border-white/8 rounded-2xl px-4 py-3 text-white text-sm placeholder-white/25 resize-none focus:outline-none focus:border-white/20 mb-4"
        />

        {error && (
          <p className="text-red-300/90 text-xs mb-3 text-center">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={uploading || !preview}
          className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all active:scale-95 disabled:opacity-30"
          style={{
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            boxShadow: '0 8px 24px rgba(168,85,247,0.35)',
          }}
        >
          {uploading ? 'Posting…' : 'Post'}
        </button>
      </div>
    </div>
  )
}

// ── Full-screen post viewer ───────────────────────────────────────────────

function PostViewer({ post, onClose }: { post: SocialPost; onClose: () => void }) {
  const avatarColor = nameToColor(post.userName)
  const vibe = VIBE_CONFIG[post.userVibe]

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col" onClick={onClose}>
      <div
        className="flex-1 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 pt-12 pb-3 bg-black">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center font-black text-white text-sm flex-shrink-0"
            style={{ background: avatarColor }}
          >
            {post.userName[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm leading-tight">{post.userName}</p>
            <p className="text-white/35 text-xs">{vibe.emoji} {vibe.label} · {timeAgo(post.createdAt)}</p>
          </div>
          <button onClick={onClose} className="text-white/50 text-2xl leading-none px-2">
            ✕
          </button>
        </div>

        {/* Image */}
        <div className="flex-1 relative bg-[#050508]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.imageUrl}
            alt={post.caption ?? 'Post'}
            className="absolute inset-0 w-full h-full object-contain"
          />
        </div>

        {/* Footer */}
        {(post.caption || post.eventTitle) && (
          <div className="bg-black px-4 pt-3 pb-10 space-y-1">
            {post.caption && (
              <p className="text-white text-sm leading-snug">
                <span className="font-bold">{post.userName}</span>{' '}
                <span className="text-white/70">{post.caption}</span>
              </p>
            )}
            {post.eventTitle && (
              <p className="text-white/35 text-xs">
                📍 at <span className="text-white/55">{post.eventTitle}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main SocialFeed ───────────────────────────────────────────────────────

export default function SocialFeed({ user }: Props) {
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [viewing, setViewing] = useState<SocialPost | null>(null)

  const fetchPosts = useCallback(async () => {
    try {
      const res = await apiFetch('/api/posts')
      if (res.ok) setPosts(await res.json())
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  function handlePosted(post: SocialPost) {
    setPosts((prev) => [post, ...prev])
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Sub-header */}
      <div className="flex-shrink-0 px-5 pb-3 flex items-center justify-between">
        <div>
          <p className="text-white/25 text-[11px] font-semibold uppercase tracking-wide">
            {posts.length} {posts.length === 1 ? 'moment' : 'moments'} shared
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-white text-sm font-bold transition-all active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            boxShadow: '0 4px 16px rgba(168,85,247,0.35)',
          }}
        >
          <span className="text-base leading-none">📷</span>
          <span className="text-xs">Post</span>
        </button>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <div className="text-3xl animate-bounce">📸</div>
            <p className="text-white/30 text-sm">Loading moments…</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3 px-8 text-center">
            <div className="text-5xl">🌙</div>
            <p className="text-white font-bold">No posts yet</p>
            <p className="text-white/35 text-sm leading-relaxed">
              Be the first to share a moment from tonight
            </p>
            <button
              onClick={() => setCreating(true)}
              className="mt-2 px-6 py-3 rounded-2xl font-bold text-white text-sm active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #a855f7, #ec4899)',
                boxShadow: '0 6px 20px rgba(168,85,247,0.35)',
              }}
            >
              Share a moment
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-0.5 px-0.5 pb-4">
            {posts.map((post) => {
              const avatarColor = nameToColor(post.userName)
              return (
                <button
                  key={post.id}
                  onClick={() => setViewing(post)}
                  className="relative aspect-square bg-white/5 overflow-hidden group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.imageUrl}
                    alt={post.caption ?? 'Post'}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-active:scale-105"
                  />
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  {/* User info */}
                  <div className="absolute bottom-0 left-0 right-0 px-2 pb-2 flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center font-black text-white text-[9px] flex-shrink-0 shadow"
                      style={{ background: avatarColor }}
                    >
                      {post.userName[0].toUpperCase()}
                    </div>
                    <p className="text-white/90 text-[10px] font-semibold truncate leading-tight">
                      {post.userName}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {creating && (
        <CreatePostModal
          user={user}
          onClose={() => setCreating(false)}
          onPosted={handlePosted}
        />
      )}
      {viewing && (
        <PostViewer post={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  )
}
