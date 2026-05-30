'use client'
import { useState } from 'react'
import useSWR from 'swr'
import Navbar from '@/components/ui/Navbar'
import BuilderCard from '@/components/feed/BuilderCard'
import { feedApi } from '@/services/api'
import { Flame, Clock, Package, TrendingUp, Zap } from 'lucide-react'
import { getMomentumColor } from '@/lib/utils'

const SORTS = [
  { key: 'momentum', label: 'Momentum', Icon: Flame  },
  { key: 'recent',   label: 'Recent',   Icon: Clock   },
  { key: 'shipped',  label: 'Repos',    Icon: Package },
]

export default function FeedPage() {
  const [sort, setSort] = useState('momentum')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useSWR(
    ['feed', sort, page],
    () => feedApi.getFeed({ sort, page, limit: 20 })
  )

  const { data: trending } = useSWR('trending', feedApi.getTrending)
  const { data: categories } = useSWR('categories', feedApi.getCategories)

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-6 md:py-8">
        {/* Header */}
        <div className="mb-5">
          <h1 className="font-mono text-xl md:text-2xl font-bold text-t1 mb-1">
            Builder<span className="text-green">Feed</span>
          </h1>
          <p className="text-t2 text-xs">
            SRM developers ranked by what they ship — not what they post.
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
                  onClick={() => { setSort(key); setPage(1) }}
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
                  {(data?.users || []).map((user: any) => (
                    <BuilderCard key={user.id} user={user} />
                  ))}
                </div>
                {data?.users?.length === 0 && (
                  <div className="text-center py-20 text-t3 font-mono text-xs">
                    No builders found.
                  </div>
                )}
                {data?.hasMore && (
                  <div className="mt-5 text-center">
                    <button onClick={() => setPage(p => p + 1)} className="btn-ghost">
                      Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sidebar — hidden on mobile, shown on lg+ */}
          <div className="hidden lg:flex flex-col gap-4">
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
                    <a href={`/profile/${u.github_username}`}
                       className="font-mono text-xs text-t1 hover:text-green transition-colors flex-1 truncate">
                      {u.github_username}
                    </a>
                    <span className="font-mono text-xs" style={{ color: getMomentumColor(u.momentum_score) }}>
                      {u.momentum_score}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top stacks */}
            {categories && categories.length > 0 && (
              <div className="card">
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-mono text-xs font-semibold">Top stacks at SRM</span>
                </div>
                <div className="space-y-2">
                  {(categories || []).slice(0, 4).map((c: any) => (
                    <div key={c.key} className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-t2 w-20 truncate">{c.key}</span>
                      <div className="flex-1 h-[3px] bg-[#222] rounded-full">
                        <div
                          className="h-[3px] rounded-full bg-green"
                          style={{ width: `${Math.min((c.count / categories[0].count) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="text-t3 text-[10px] font-mono w-6 text-right">{c.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* What is this */}
            <div className="card border-green/20">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={12} className="text-green" />
                <span className="font-mono text-xs font-semibold">What is this?</span>
              </div>
              <p className="text-t2 text-[11px] leading-relaxed mb-3">
                BuildFeed ranks SRM developers by{' '}
                <span className="text-t1">actual output</span> — repos, commits, shipped projects.
                No followers. No influencers.
              </p>
              <a href={`${process.env.NEXT_PUBLIC_API_URL}/auth/github`}
                 className="btn-primary w-full justify-center text-[11px]">
                Add your GitHub
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
