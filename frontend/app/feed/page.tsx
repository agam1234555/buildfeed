'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import useSWRInfinite from 'swr/infinite'
import Navbar from '@/components/ui/Navbar'
import BuilderCard from '@/components/feed/BuilderCard'
import { API_BASE_URL, feedApi } from '@/services/api'
import { DEMO } from '@/services/demo'
import { Flame, Clock, Package, TrendingUp, Zap } from 'lucide-react'
import { getMomentumColor } from '@/lib/utils'

const SORTS = [
  { key: 'momentum', label: 'Momentum', Icon: Flame  },
  { key: 'recent',   label: 'Recent',   Icon: Clock   },
  { key: 'shipped',  label: 'Repos',    Icon: Package },
]

// ── Derive real stack counts from feed users ──────────────────────────────────
const STACK_COLORS: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#f7df1e', Python: '#3572a5',
  React: '#61dafb', 'Next.js': '#f0f0f0', 'Node.js': '#68a063',
  Go: '#00add8', Rust: '#dea584', Java: '#b07219', 'C++': '#f34b7d',
  Kotlin: '#a97bff', Flutter: '#54c5f8', Docker: '#384d54',
  ML: '#b388ff', TensorFlow: '#ff6f00', PyTorch: '#ee4c2c',
}

function TopStacks({ users }: { users: any[] }) {
  const counts: Record<string, number> = {}
  for (const u of users) {
    for (const s of (u.stack || [])) {
      counts[s] = (counts[s] || 0) + 1
    }
  }
  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  if (!sorted.length) return null
  const max = sorted[0][1]

  return (
    <div className="card">
      <div className="font-mono text-xs font-semibold mb-3">Top stacks at SRM</div>
      <div className="space-y-2">
        {sorted.map(([lang, count]) => {
          const color = STACK_COLORS[lang] || '#888'
          return (
            <div key={lang} className="flex items-center gap-2">
              <span className="font-mono text-[10px] w-20 truncate" style={{ color }}>
                {lang}
              </span>
              <div className="flex-1 h-[3px] bg-[#222] rounded-full">
                <div
                  className="h-[3px] rounded-full transition-all duration-500"
                  style={{ width: `${(count / max) * 100}%`, background: color }}
                />
              </div>
              <span className="text-t3 text-[10px] font-mono w-6 text-right">{count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function FeedPage() {
  const [sort, setSort] = useState('momentum')
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setLoggedIn(!!localStorage.getItem('buildfeed_user_id'))
    }
  }, [])

  // Each "Load more" adds a page below the ones already shown.
  const { data: pages, isLoading, setSize } = useSWRInfinite(
    (i: number, prev: any) => (prev && !prev.hasMore ? null : ['feed', sort, i + 1]),
    ([, s, page]: [string, string, number]) => feedApi.getFeed({ sort: s, page, limit: 20 })
  )
  const users = (pages || []).flatMap((p: any) => p?.users || [])
  const hasMore = pages?.[pages.length - 1]?.hasMore
  const failed = pages && !pages[0]

  const { data: trending } = useSWR('trending', feedApi.getTrending)
  const { data: stats } = useSWR('stats', feedApi.getStats)

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-6 md:py-8">
        {/* Header */}
        <div className="mb-5">
          <h1 className="font-mono text-xl md:text-2xl font-bold text-t1 mb-1">
            Build<span className="text-green">Feed</span>
          </h1>
          <p className="text-t2 text-xs">
            SRM developers ranked by what they ship, not what they post.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-6">
          {/* Feed */}
          <div>
            {/* Sort pills */}
            <div className="flex items-center gap-1.5 mb-4 flex-wrap">
              {SORTS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  onClick={() => setSort(key)}
                  className={`pill flex items-center gap-1.5 ${sort === key ? 'pill-active' : 'pill-passive'}`}
                >
                  <Icon size={11} />{label}
                </button>
              ))}
            </div>

            {/* Cards */}
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="card h-32 animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {users.map((user: any) => (
                    <BuilderCard key={user.id} user={user} />
                  ))}
                </div>
                {users.length === 0 && (
                  <div className="text-center py-20 text-t3 font-mono text-xs">
                    {failed ? 'The feed could not be loaded. Please try again in a minute.' : 'No builders found.'}
                  </div>
                )}
                {hasMore && (
                  <div className="mt-5 text-center">
                    <button onClick={() => setSize(n => n + 1)} className="btn-ghost">
                      Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sidebar — visible on mobile (bottom), shown on right on lg+ */}
          <div className="flex flex-col gap-4">
            {/* Trending */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={12} className="text-orange" />
                <span className="font-mono text-xs font-semibold">Trending</span>
              </div>
              <div className="space-y-2.5">
                {(trending || []).slice(0, 5).map((u: any, i: number) => (
                  <div key={u.id} className="flex items-center gap-2">
                    <span className="text-t3 text-[10px] font-mono w-3">{i + 1}</span>
                    <div
                      className="w-6 h-6 rounded-full border flex items-center justify-center
                                 font-mono font-bold text-[9px] shrink-0"
                      style={{
                        color: getMomentumColor(u.momentum_score),
                        background: `${getMomentumColor(u.momentum_score)}15`,
                        borderColor: `${getMomentumColor(u.momentum_score)}30`,
                      }}
                    >
                      {u.github_username.slice(0,2).toUpperCase()}
                    </div>
                    <Link href={`/profile/${u.github_username}`}
                       className="font-mono text-xs text-t1 hover:text-green transition-colors flex-1 truncate">
                      {u.github_username}
                    </Link>
                    <span className="font-mono text-xs" style={{ color: getMomentumColor(u.momentum_score) }}>
                      {u.momentum_score}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top stacks — pull from users stack arrays, not categories */}
            <TopStacks users={users} />

            {/* Quick stats */}
            <div className="card">
              <div className="font-mono text-xs font-semibold mb-3">SRM builders</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Verified',  val: stats?.verified || 0,        color: '#00e676' },
                  { label: 'On fire',   val: stats?.onFire || 0, color: '#ff6b35' },
                  { label: 'Active',    val: stats?.active || 0, color: '#4da6ff' },
                  { label: 'Total',     val: stats?.total || 0,                                                   color: '#888'    },
                ].map(({ label, val, color }) => (
                  <div key={label} className="bg-[#1a1a1a] rounded p-2 text-center">
                    <div className="font-mono text-base font-bold" style={{ color }}>{val}</div>
                    <div className="text-t3 text-[10px] font-mono">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Founder Widget */}
            {!DEMO && <Link href="/profile/agam1234555" className="card border-green/20 hover:border-green/50 transition-colors block cursor-pointer group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full border border-green/30 bg-green/10 flex items-center justify-center shrink-0">
                  <span className="font-mono text-lg font-bold text-green">⚡</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-t1 group-hover:text-green transition-colors">agam1234555</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border bg-green/10 border-green/30 text-green">
                      Founder
                    </span>
                  </div>
                  <p className="text-t3 text-[10px] mt-0.5">Building BuildFeed</p>
                </div>
              </div>
            </Link>}

            {/* What is this */}
            <div className={`card border-green/20 ${!loggedIn && !DEMO ? 'fixed bottom-4 left-4 right-4 z-50 shadow-2xl bg-[#0a0a0a]/95 backdrop-blur-md lg:static lg:shadow-none lg:bg-[#111] lg:z-auto' : ''}`}>
              <div className="flex items-center gap-2 mb-2">
                <Zap size={12} className="text-green" />
                <span className="font-mono text-xs font-semibold">What is this?</span>
              </div>
              <p className="text-t2 text-[11px] leading-relaxed mb-3">
                BuildFeed ranks SRM developers by{' '}
                <span className="text-t1">actual output</span>: repos, commits, shipped projects.
                No followers. No influencers.
              </p>
              {!loggedIn && !DEMO && (
                <a
                  href={`${API_BASE_URL}/auth/github`}
                  className="btn-primary w-full justify-center text-[11px]"
                >
                  Add your GitHub
                </a>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
