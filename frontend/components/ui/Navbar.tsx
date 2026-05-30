'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Zap, LogOut } from 'lucide-react'
import { useAuth } from '@/lib/useAuth'
import { API_BASE_URL } from '@/services/api'
import { getMomentumColor } from '@/lib/utils'

export default function Navbar() {
  const path          = usePathname()
  const { user, loading, logout } = useAuth()

  return (
    <nav className="sticky top-0 z-50 border-b border-[#2a2a2a] bg-[#0a0a0a]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 h-12 flex items-center gap-3">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 shrink-0">
          <Zap size={15} className="text-green" />
          <span className="font-mono font-semibold text-sm text-t1">
            Build<span className="text-green">Feed</span>
          </span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {[
            { href: '/feed',     label: 'Feed'     },
            { href: '/discover', label: 'Discover' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`text-xs px-2.5 py-1.5 rounded transition-colors font-mono ${
                path === href ? 'text-t1 bg-[#1a1a1a]' : 'text-t2 hover:text-t1'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Search — desktop only */}
        <div className="hidden sm:block flex-1 max-w-[200px] ml-1">
          <input
            placeholder="search builders..."
            readOnly
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-md
                       px-3 py-1.5 text-xs font-mono text-t3
                       placeholder:text-t3 focus:outline-none cursor-default"
          />
        </div>

        {/* Auth — right side */}
        <div className="ml-auto flex items-center gap-2">
          {!loading && user ? (
            // Logged in state
            <div className="flex items-center gap-2">
              <Link
                href={`/profile/${user.github_username}`}
                className="flex items-center gap-2 btn-ghost py-1 px-2"
              >
                <div
                  className="w-5 h-5 rounded-full border flex items-center justify-center
                             font-mono font-bold text-[9px] shrink-0"
                  style={{
                    color:       getMomentumColor(user.momentum_score),
                    background:  `${getMomentumColor(user.momentum_score)}15`,
                    borderColor: `${getMomentumColor(user.momentum_score)}40`,
                  }}
                >
                  {user.github_username.slice(0,2).toUpperCase()}
                </div>
                <span className="font-mono text-xs text-t1 hidden sm:block">
                  {user.github_username}
                </span>
              </Link>
              <button
                onClick={logout}
                className="btn-ghost py-1 px-2 text-[10px]"
                title="Logout"
              >
                <LogOut size={11} />
              </button>
            </div>
          ) : !loading ? (
            // Logged out state
            <a
              href={`${API_BASE_URL}/auth/github`}
              className="btn-ghost text-xs py-1.5 px-2.5"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              <span className="hidden sm:inline">Login with GitHub</span>
              <span className="sm:hidden">Login</span>
            </a>
          ) : null}
        </div>

      </div>
    </nav>
  )
}
