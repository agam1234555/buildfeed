'use client'
import { useState, useMemo } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import Navbar from '@/components/ui/Navbar'
import StackBadges from '@/components/ui/StackBadges'
import MomentumScore from '@/components/ui/MomentumScore'
import { feedApi } from '@/services/api'
import { timeAgo, getMomentumColor } from '@/lib/utils'
import { Search, X } from 'lucide-react'

// ── All stacks we filter by ───────────────────────────────────────────────────
const ALL_STACKS = [
  'TypeScript','JavaScript','Python','React','Next.js',
  'Node.js','Go','Rust','Java','Kotlin','Flutter','C++',
  'C#','Docker','ML','TensorFlow','PyTorch','MongoDB',
  'PostgreSQL','Vue','Django','Flask',
]

// ── Avatar helper ─────────────────────────────────────────────────────────────
const COLORS = [
  ['#00e676','rgba(0,230,118,0.08)'],
  ['#4da6ff','rgba(77,166,255,0.08)'],
  ['#b388ff','rgba(179,136,255,0.08)'],
  ['#ff6b35','rgba(255,107,53,0.08)'],
  ['#ffd93d','rgba(255,217,61,0.08)'],
]
function avatarColor(s: string): [string, string] {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff
  return COLORS[Math.abs(h) % COLORS.length] as [string, string]
}

// ── Builder row (compact) ─────────────────────────────────────────────────────
function BuilderRow({ user, rank }: { user: any; rank: number }) {
  const [color, bg] = avatarColor(user.github_username)
  const mColor = getMomentumColor(user.momentum_score)

  return (
    <Link href={`/profile/${user.github_username}`}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#1a1a1a]
                      hover:bg-[#111] transition-colors cursor-pointer group">

        {/* Rank */}
        <span className="font-mono text-xs text-t3 w-5 shrink-0 text-right">
          {rank}
        </span>

        {/* Avatar */}
        <div
          className="w-8 h-8 rounded-full border flex items-center justify-center
                     font-mono font-bold text-xs shrink-0"
          style={{ color, background: bg, borderColor: `${color}33` }}
        >
          {user.github_username.slice(0, 2).toUpperCase()}
        </div>

        {/* Name + bio */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm text-t1 group-hover:text-green
                             transition-colors truncate">
              {user.github_username}
            </span>
            {user.name && user.name !== user.github_username && (
              <span className="text-t3 text-xs truncate hidden sm:block">
                {user.name}
              </span>
            )}
          </div>
          {user.bio && (
            <p className="text-t3 text-[10px] truncate mt-0.5">{user.bio}</p>
          )}
        </div>

        {/* Stack */}
        <div className="hidden md:block shrink-0 w-40">
          <StackBadges stack={user.stack || []} max={3} />
        </div>

        {/* Last commit */}
        <span className="text-t3 text-[10px] font-mono shrink-0 hidden lg:block w-24 text-right">
          {timeAgo(user.last_commit_at) || '—'}
        </span>

        {/* Score */}
        <div className="shrink-0 text-right w-12">
          <span className="font-mono text-sm font-bold" style={{ color: mColor }}>
            {user.momentum_score}
          </span>
        </div>

      </div>
    </Link>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DiscoverPage() {
  const [search,       setSearch]       = useState('')
  const [activeStacks, setActiveStacks] = useState<string[]>([])
  const [sort,         setSort]         = useState('momentum')

  // Fetch all users (no pagination on discover — full list)
  const { data, isLoading } = useSWR(
    ['discover', sort],
    () => feedApi.getFeed({ sort, limit: 5000, page: 1 })
  )

  const users = data?.users || []
  const totalBuilders = data?.total || users.length

  // Client-side filter by search + stack
  const filtered = useMemo(() => {
    let list = users

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((u: any) =>
        u.github_username?.toLowerCase().includes(q) ||
        u.name?.toLowerCase().includes(q) ||
        u.bio?.toLowerCase().includes(q)
      )
    }

    if (activeStacks.length > 0) {
      list = list.filter((u: any) =>
        activeStacks.every(s => (u.stack || []).includes(s))
      )
    }

    return list
  }, [users, search, activeStacks])

  function toggleStack(s: string) {
    setActiveStacks(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    )
  }

  function clearFilters() {
    setSearch('')
    setActiveStacks([])
  }

  const hasFilters = search.trim() || activeStacks.length > 0

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-6">
          <h1 className="font-mono text-xl font-bold text-t1 mb-1">
            Discover<span className="text-green"> builders</span>
          </h1>
          <p className="text-t2 text-xs">
            Filter by stack, search by name. {totalBuilders} verified SRM builders.
          </p>
        </div>

        {/* Search + filters */}
        <div className="card mb-4 space-y-3">

          {/* Search bar */}
          <div className="flex items-center bg-[#1a1a1a] border border-[#2a2a2a] rounded-md px-3 focus-within:border-green/40 transition-colors">
            <Search size={14} className="text-t3 shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, username, or bio..."
              className="w-full bg-transparent border-none py-2 pl-2.5 text-sm font-mono text-t1
                         placeholder:text-t3 focus:outline-none focus:ring-0"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="text-t3 hover:text-t1 shrink-0 ml-1"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Stack filters */}
          <div className="flex flex-wrap gap-1.5">
            {ALL_STACKS.map(s => (
              <button
                key={s}
                onClick={() => toggleStack(s)}
                className={`pill text-[10px] ${
                  activeStacks.includes(s) ? 'pill-active' : 'pill-passive'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Active filter summary */}
          {hasFilters && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-t3 text-[10px] font-mono">
                {filtered.length} result{filtered.length !== 1 ? 's' : ''}
              </span>
              <button
                onClick={clearFilters}
                className="text-[10px] text-t3 hover:text-green font-mono
                           flex items-center gap-1 transition-colors"
              >
                <X size={10} /> clear filters
              </button>
            </div>
          )}
        </div>

        {/* Sort row */}
        <div className="flex items-center justify-between mb-2 px-1">
          <div className="flex items-center gap-1">
            {[
              { key: 'momentum', label: 'Momentum' },
              { key: 'recent',   label: 'Recent'   },
              { key: 'shipped',  label: 'Repos'    },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setSort(key)}
                className={`pill text-[10px] ${sort === key ? 'pill-active' : 'pill-passive'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-t3 text-[10px] font-mono">
            {filtered.length} builders
          </span>
        </div>

        {/* Table header */}
        <div className="flex items-center gap-3 px-4 py-2 border-b border-[#2a2a2a]">
          <span className="text-t3 text-[10px] font-mono w-5 text-right">#</span>
          <span className="text-t3 text-[10px] font-mono w-8 shrink-0" />
          <span className="text-t3 text-[10px] font-mono flex-1">Builder</span>
          <span className="text-t3 text-[10px] font-mono hidden md:block shrink-0 w-40">Stack</span>
          <span className="text-t3 text-[10px] font-mono hidden lg:block shrink-0 w-24 text-right">Last commit</span>
          <span className="text-t3 text-[10px] font-mono shrink-0 w-12 text-right">Score</span>
        </div>

        {/* Builder list */}
        <div className="bg-[#0d0d0d] border border-[#2a2a2a] border-t-0 rounded-b-lg overflow-hidden">
          {isLoading ? (
            Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-14 border-b border-[#1a1a1a] animate-pulse bg-[#111]" />
            ))
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-t3 font-mono text-xs">
              No builders match your filters.
            </div>
          ) : (
            filtered.map((user: any, i: number) => (
              <BuilderRow key={user.id} user={user} rank={i + 1} />
            ))
          )}
        </div>

      </main>
    </div>
  )
}
