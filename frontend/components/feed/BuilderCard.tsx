'use client'
import { useRouter } from 'next/navigation'
import { MapPin, GitCommit, Package, ExternalLink } from 'lucide-react'
import { IconBrandGithub } from '@tabler/icons-react'
import MomentumScore from '@/components/ui/MomentumScore'
import StackBadges from '@/components/ui/StackBadges'
import { timeAgo, truncate, getMomentumColor } from '@/lib/utils'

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

const STATUS_STYLE: Record<string, [string,string]> = {
  active:    ['#00e676','rgba(0,230,118,0.1)'],
  shipped:   ['#4da6ff','rgba(77,166,255,0.1)'],
  wip:       ['#ff6b35','rgba(255,107,53,0.1)'],
  paused:    ['#888','rgba(136,136,136,0.1)'],
  abandoned: ['#555','rgba(85,85,85,0.1)'],
}

function ProjectRow({ project }: { project: any }) {
  const [sc, sbg] = STATUS_STYLE[project.status] || STATUS_STYLE.wip
  return (
    <div className="flex items-center gap-2 py-2 border-t border-[#1a1a1a]">
      <span
        className="text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0"
        style={{ color: sc, background: sbg, borderColor: `${sc}40` }}
      >
        {project.status}
      </span>
      <span className="font-mono text-xs text-t1 truncate flex-1 min-w-0">
        {project.name}
      </span>
      {project.description && (
        <span className="text-t3 text-[11px] truncate hidden sm:block" style={{ maxWidth: 220 }}>
          {project.description}
        </span>
      )}
      <div className="flex gap-1 shrink-0">
        {project.demo_url && (
          <a href={project.demo_url} target="_blank" rel="noopener noreferrer"
             onClick={e => e.stopPropagation()}
             className="text-t3 hover:text-green transition-colors p-1">
            <ExternalLink size={11} />
          </a>
        )}
        <a href={project.github_url} target="_blank" rel="noopener noreferrer"
           onClick={e => e.stopPropagation()}
           className="text-t3 hover:text-t1 transition-colors p-1">
          <IconBrandGithub size={11} />
        </a>
      </div>
    </div>
  )
}

export default function BuilderCard({ user }: { user: any }) {
  const router = useRouter()
  const [color, bg] = avatarColor(user.github_username)
  const activeProjects = (user.projects || [])
    .filter((p: any) => p.status === 'active' || p.status === 'shipped' || p.status === 'wip')
    .slice(0, 2)

  return (
    <div 
      className="card group cursor-pointer animate-slide-up"
      onClick={() => router.push(`/profile/${user.github_username}`)}
    >
        {/* Top row */}
        <div className="flex items-start gap-3 mb-3">
          {/* Avatar */}
          <div
            className="w-10 h-10 rounded-full border flex items-center justify-center
                       font-mono font-bold text-sm shrink-0 transition-colors"
            style={{ color, background: bg, borderColor: `${color}33` }}
          >
            {user.github_username.slice(0,2).toUpperCase()}
          </div>

          {/* Identity */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-semibold text-sm text-t1 group-hover:text-green transition-colors">
                {user.github_username}
              </span>
              {user.is_claimed && (
                <span className="text-[9px] font-mono px-1.5 py-[1px] rounded-[4px] border bg-[rgba(0,230,118,0.1)] border-[rgba(0,230,118,0.3)] text-green flex items-center shrink-0">
                  ✓ Verified Builder
                </span>
              )}
              {user.name && user.name !== user.github_username && (
                <span className="text-t3 text-xs">{user.name}</span>
              )}
            </div>
            {user.bio && (
              <p className="text-t2 text-xs mt-0.5 leading-relaxed">
                {truncate(user.bio, 90)}
              </p>
            )}
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {user.location && (
                <span className="flex items-center gap-1 text-t3 text-[10px]">
                  <MapPin size={9} />{user.location}
                </span>
              )}
              {user.last_commit_at && (
                <span className="flex items-center gap-1 text-t3 text-[10px]">
                  <GitCommit size={9} />{timeAgo(user.last_commit_at)}
                </span>
              )}
              {user.total_projects > 0 && (
                <span className="flex items-center gap-1 text-t3 text-[10px]">
                  <Package size={9} />{user.total_projects} shipped
                </span>
              )}
            </div>
          </div>

          {/* Score */}
          <div className="w-[88px] shrink-0">
            <MomentumScore score={user.momentum_score || 0} size="sm" />
          </div>
        </div>

        {/* Stack */}
        {user.stack?.length > 0 && (
          <div className="mb-2">
            <StackBadges stack={user.stack} max={5} />
          </div>
        )}

        {/* Projects */}
        {activeProjects.length > 0 && (
          <div>
            {activeProjects.map((p: any) => (
              <ProjectRow key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
  )
}
