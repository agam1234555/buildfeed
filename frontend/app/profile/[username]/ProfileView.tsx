'use client'
import { useState } from 'react'
import useSWR, { mutate as globalMutate } from 'swr'
import Link from 'next/link'
import { MapPin, Globe, GitCommit, Package, RefreshCw, ExternalLink } from 'lucide-react'
import { IconBrandGithub } from '@tabler/icons-react'
import Navbar from '@/components/ui/Navbar'
import MomentumScore from '@/components/shared/MomentumScore'
import StackBadges from '@/components/ui/StackBadges'
import { usersApi } from '@/services/api'
import { DEMO } from '@/services/demo'
import { timeAgo, truncate, getMomentumColor } from '@/lib/utils'

// ── Initials avatar ───────────────────────────────────────────────────────────
const COLORS = [
  ['#00e676','rgba(0,230,118,0.08)'],
  ['#4da6ff','rgba(77,166,255,0.08)'],
  ['#b388ff','rgba(179,136,255,0.08)'],
  ['#ff6b35','rgba(255,107,53,0.08)'],
  ['#ffd93d','rgba(255,217,61,0.08)'],
]
function avatarColor(s: string): [string,string] {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff
  return COLORS[Math.abs(h) % COLORS.length] as [string,string]
}

// ── Commit heatmap ────────────────────────────────────────────────────────────
function Heatmap({ activity }: { activity: any[] }) {
  // Build 52-week x 7-day grid (like GitHub contribution graph)
  const today = new Date()
  const dayMap: Record<string, number> = {}

  for (const row of activity) {
    dayMap[row.commit_date] = (dayMap[row.commit_date] || 0) + (row.commit_count || 1)
  }

  // Build array of 364 days (52 weeks), oldest first
  const days: { date: string; count: number }[] = []
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    days.push({ date: dateStr, count: dayMap[dateStr] || 0 })
  }

  const max = Math.max(...days.map(d => d.count), 1)
  function level(n: number) {
    if (n === 0) return 0
    const pct = n / max
    if (pct < 0.25) return 1
    if (pct < 0.50) return 2
    if (pct < 0.75) return 3
    return 4
  }
  const BG = ['#1a1a1a','rgba(0,230,118,0.20)','rgba(0,230,118,0.40)','rgba(0,230,118,0.65)','#00e676']

  // Render as 7 rows x 52 cols (row = day of week, col = week)
  return (
    <div className="mt-2 overflow-x-auto">
      <div
        className="grid gap-[2px] min-w-0"
        style={{
          gridTemplateRows:    'repeat(7, 11px)',
          gridTemplateColumns: 'repeat(52, 11px)',
          gridAutoFlow:        'column',
          width:               'fit-content',
        }}
      >
        {days.map((d, i) => (
          <div
            key={i}
            title={`${d.date}: ${d.count} commits`}
            style={{
              width: 11, height: 11,
              borderRadius: 2,
              background: BG[level(d.count)],
              flexShrink: 0,
            }}
          />
        ))}
      </div>
    </div>
  )
}

// ── Project card ──────────────────────────────────────────────────────────────
function ProjectCard({ project }: { project: any }) {
  const STATUS: Record<string, [string,string]> = {
    active:    ['#00e676','rgba(0,230,118,0.1)'],
    shipped:   ['#4da6ff','rgba(77,166,255,0.1)'],
    wip:       ['#ff6b35','rgba(255,107,53,0.1)'],
    paused:    ['#888','rgba(136,136,136,0.1)'],
    abandoned: ['#555','rgba(85,85,85,0.1)'],
  }
  const [sc, sbg] = STATUS[project.status] || STATUS.wip

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
              style={{ color: sc, background: sbg, borderColor: `${sc}40` }}
            >
              {project.status}
            </span>
            <span className="font-mono text-sm font-semibold text-t1 truncate">
              {project.name}
            </span>
          </div>
          {project.description && (
            <p className="text-t2 text-xs leading-relaxed">
              {truncate(project.description, 100)}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2">
            {project.stack?.length > 0 && (
              <StackBadges stack={project.stack} max={3} />
            )}
            <div className="flex items-center gap-3 ml-auto shrink-0">
              {project.stars > 0 && (
                <span className="text-t3 text-[10px] font-mono">⭐ {project.stars}</span>
              )}
              {project.last_commit_at && (
                <span className="text-t3 text-[10px] font-mono">
                  {timeAgo(project.last_commit_at)}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {project.demo_url && (
            <a href={project.demo_url} target="_blank" rel="noopener noreferrer"
               className="btn-ghost py-1 px-2">
              <ExternalLink size={11} />
            </a>
          )}
          <a href={project.github_url} target="_blank" rel="noopener noreferrer"
             className="btn-ghost py-1 px-2">
            <IconBrandGithub size={11} />
          </a>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ProfileView({ username }: { username: string }) {
  const { data: user, isLoading, mutate } = useSWR(
    `profile/${username}`,
    () => usersApi.getProfile(username)
  )

  const { data: activity } = useSWR(
    user ? `activity/${username}` : null,
    () => usersApi.getActivity(username)
  )

  const [isSyncing, setIsSyncing] = useState(false)

  async function handleSync() {
    if (isSyncing) return
    setIsSyncing(true)
    await usersApi.syncUser(username)
    await mutate() // refresh profile
    await globalMutate(`activity/${username}`) // refresh heatmap
    setIsSyncing(false)
  }

  if (isLoading) return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-3">
        <div className="card h-32 animate-pulse" />
        <div className="card h-48 animate-pulse" />
      </div>
    </div>
  )

  if (!user) return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="font-mono text-t3 text-sm">Builder not found.</p>
        <Link href="/feed" className="btn-ghost mt-4 inline-flex">← Back to feed</Link>
      </div>
    </div>
  )

  const [color, bg] = avatarColor(username)
  const momentumColor = getMomentumColor(user.momentum_score)

  const active    = (user.projects || []).filter((p: any) => ['active', 'wip', 'paused'].includes(p.status))
  const shipped   = (user.projects || []).filter((p: any) => p.status === 'shipped')
  const abandoned = (user.projects || []).filter((p: any) => p.status === 'abandoned')

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">

        {/* ── Hero ── */}
        <div className="card">
          <div className="flex items-start gap-4">
            <div
              className="w-14 h-14 rounded-full border flex items-center justify-center font-mono font-bold text-lg shrink-0"
              style={{ color, background: bg, borderColor: `${color}33` }}
            >
              {username.slice(0,2).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-mono text-lg font-bold text-t1">{username}</h1>
                    {user.is_founder ? (
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded border
                                       bg-yellow/10 border-yellow/30 text-yellow">
                        ⚡ Founder
                      </span>
                    ) : user.is_claimed ? (
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded border
                                       bg-green/10 border-green/30 text-green">
                        ✓ Verified
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded border
                                       bg-blue/10 border-blue/20 text-blue">
                        Not claimed yet
                      </span>
                    )}
                  </div>
                  {user.name && user.name !== username && (
                    <p className="text-t2 text-xs mt-0.5">{user.name}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  {!DEMO && <button onClick={handleSync} disabled={isSyncing} className={`btn-ghost py-1 px-2 text-[10px] ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <RefreshCw size={11} className={isSyncing ? 'animate-spin' : ''} /> <span className="hidden sm:inline">{isSyncing ? 'Syncing...' : 'Sync'}</span>
                  </button>}
                  <a href={user.github_url} target="_blank" rel="noopener noreferrer"
                     className="btn-ghost py-1 px-2 text-[10px]">
                    <IconBrandGithub size={11} /> <span className="hidden sm:inline">GitHub</span>
                  </a>
                </div>
              </div>

              {user.bio && (
                <p className="text-t2 text-xs mt-2 leading-relaxed">{user.bio}</p>
              )}

              <div className="flex flex-wrap gap-4 mt-2">
                {user.location && (
                  <span className="flex items-center gap-1 text-t3 text-[10px]">
                    <MapPin size={10} /> {user.location}
                  </span>
                )}
                {user.website && (
                  <a href={user.website} target="_blank" rel="noopener noreferrer"
                     className="flex items-center gap-1 text-t3 hover:text-green text-[10px] transition-colors">
                    <Globe size={10} /> {user.website}
                  </a>
                )}
                {user.last_commit_at && (
                  <span className="flex items-center gap-1 text-t3 text-[10px]">
                    <GitCommit size={10} /> last commit {timeAgo(user.last_commit_at)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#2a2a2a] mt-4 rounded-lg overflow-hidden">
            {[
              { val: user.momentum_score, label: 'momentum', color: momentumColor },
              { val: shipped.length,      label: 'shipped',  color: '#4da6ff'     },
              { val: active.length,       label: 'active',   color: '#00e676'     },
              { val: abandoned.length,    label: 'abandoned',color: '#555'        },
            ].map(({ val, label, color: c }) => (
              <div key={label} className="bg-[#111] py-3 text-center">
                <div className="font-mono text-lg font-bold" style={{ color: c }}>{val}</div>
                <div className="text-t3 text-[10px] font-mono mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Momentum + Heatmap ── */}
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs font-semibold text-t2">Momentum score</span>
          </div>
          <MomentumScore score={user.momentum_score || 0} />

          <div className="mt-4">
            <p className="text-t3 text-[10px] font-mono mb-1">
              Commit activity, last 12 months
            </p>
            <Heatmap activity={activity || []} />
          </div>
        </div>

        {/* ── Stack fingerprint ── */}
        {user.stack?.length > 0 && (
          <div className="card">
            <p className="font-mono text-xs font-semibold text-t2 mb-2">
              Stack fingerprint
            </p>
            <StackBadges stack={user.stack} max={12} />
          </div>
        )}

        {/* ── Projects ── */}
        <div className="space-y-4">
          {active.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-green animate-pulse" />
                <span className="font-mono text-xs font-semibold text-t2">Building</span>
              </div>
              <div className="space-y-2">
                {active.map((p: any) => <ProjectCard key={p.id} project={p} />)}
              </div>
            </div>
          )}

          {shipped.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Package size={12} className="text-blue" />
                <span className="font-mono text-xs font-semibold text-t2">Shipped</span>
              </div>
              <div className="space-y-2">
                {shipped.map((p: any) => <ProjectCard key={p.id} project={p} />)}
              </div>
            </div>
          )}

          {abandoned.length > 0 && (
            <div className="opacity-50">
              <p className="font-mono text-xs text-t3 mb-2">👻 Abandoned</p>
              <div className="space-y-2">
                {abandoned.map((p: any) => <ProjectCard key={p.id} project={p} />)}
              </div>
            </div>
          )}
        </div>

      </main>
    </div>
  )
}
