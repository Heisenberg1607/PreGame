'use client'

type View = 'feed' | 'social' | 'create' | 'map'

interface Props {
  current: View
  onChange: (v: View) => void
}

const FeedIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="3" cy="6" r="0.5" fill="currentColor" />
    <circle cx="3" cy="12" r="0.5" fill="currentColor" />
    <circle cx="3" cy="18" r="0.5" fill="currentColor" />
  </svg>
)

const CameraIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
)

const MapIcon = () => (
  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
    <line x1="8" y1="2" x2="8" y2="18" />
    <line x1="16" y1="6" x2="16" y2="22" />
  </svg>
)

export default function BottomNav({ current, onChange }: Props) {
  return (
    <nav className="flex-shrink-0 glass-strong border-t border-white/5 px-4 pb-8 pt-3">
      <div className="flex items-center justify-around">
        {/* Feed */}
        <button
          onClick={() => onChange('feed')}
          className="flex flex-col items-center gap-1.5 group"
        >
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 ${
              current === 'feed'
                ? 'bg-white/10 text-white shadow-lg'
                : 'text-white/30 group-active:bg-white/5'
            }`}
          >
            <FeedIcon />
          </div>
          <span
            className={`text-[10px] font-semibold tracking-wide uppercase transition-colors ${
              current === 'feed' ? 'text-white' : 'text-white/25'
            }`}
          >
            Feed
          </span>
        </button>

        {/* Social */}
        <button
          onClick={() => onChange('social')}
          className="flex flex-col items-center gap-1.5 group"
        >
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 ${
              current === 'social'
                ? 'bg-white/10 text-white shadow-lg'
                : 'text-white/30 group-active:bg-white/5'
            }`}
          >
            <CameraIcon />
          </div>
          <span
            className={`text-[10px] font-semibold tracking-wide uppercase transition-colors ${
              current === 'social' ? 'text-white' : 'text-white/25'
            }`}
          >
            Socials
          </span>
        </button>

        {/* Create (elevated center) */}
        <button
          onClick={() => onChange('create')}
          className="flex flex-col items-center gap-1.5 -mt-4 group"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center shadow-xl shadow-purple-500/30 transition-transform duration-150 group-active:scale-95">
            <span className="text-white text-2xl font-light leading-none">+</span>
          </div>
          <span className="text-[10px] font-semibold tracking-wide uppercase text-white/40">
            Drop Pin
          </span>
        </button>

        {/* Map */}
        <button
          onClick={() => onChange('map')}
          className="flex flex-col items-center gap-1.5 group"
        >
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 ${
              current === 'map'
                ? 'bg-white/10 text-white shadow-lg'
                : 'text-white/30 group-active:bg-white/5'
            }`}
          >
            <MapIcon />
          </div>
          <span
            className={`text-[10px] font-semibold tracking-wide uppercase transition-colors ${
              current === 'map' ? 'text-white' : 'text-white/25'
            }`}
          >
            Map
          </span>
        </button>
      </div>
    </nav>
  )
}
