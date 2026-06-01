import Link from 'next/link'
import { Zap, Github, TrendingUp, Code2, Eye } from 'lucide-react'
import { authApi } from '@/lib/api'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Nav */}
      <nav className="border-b border-border px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={18} className="text-accent-green" />
          <span className="font-mono font-semibold text-sm">
            Build<span className="text-accent-green">Feed</span>
          </span>
        </div>
        <Link href="/feed" className="text-text-secondary hover:text-text-primary text-sm font-mono transition-colors">
          Browse Feed →
        </Link>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">

          {/* Badge */}
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent-green/30 text-accent-green text-xs font-mono bg-accent-green/5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse" />
            Anti-influencer feed
          </span>

          {/* Headline */}
          <h1 className="font-mono text-4xl md:text-5xl font-bold text-text-primary leading-tight">
            Discover builders
            <br />
            <span className="text-accent-green">not talkers.</span>
          </h1>

          <p className="text-text-secondary text-lg leading-relaxed max-w-lg mx-auto">
            BuildFeed ranks developers by what they actually ship —
            commits, projects, consistent output. Zero followers. Zero engagement bait.
          </p>

          {/* CTAs */}
          <div className="flex items-center gap-3 justify-center flex-wrap">
            <a href={authApi.loginUrl} className="btn-primary text-base px-6 py-3">
              <Github size={16} />
              Add my GitHub profile
            </a>
            <Link href="/feed" className="btn-secondary text-base px-6 py-3">
              Browse feed
            </Link>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-16 text-left">
            {[
              {
                icon: TrendingUp,
                color: 'text-accent-green',
                title: 'Momentum Score',
                desc: 'Ranked by commit consistency and shipping frequency. Not followers.'
              },
              {
                icon: Code2,
                color: 'text-accent-blue',
                title: 'Stack Fingerprint',
                desc: 'See what someone actually builds with — auto-detected from real repos.'
              },
              {
                icon: Eye,
                color: 'text-accent-orange',
                title: 'Ghost Detector',
                desc: 'Flags projects abandoned mid-build. Know who actually finishes.'
              },
            ].map(({ icon: Icon, color, title, desc }) => (
              <div key={title} className="card">
                <Icon size={18} className={`${color} mb-3`} />
                <h3 className="font-mono text-sm font-semibold text-text-primary mb-1">
                  {title}
                </h3>
                <p className="text-text-secondary text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-text-muted text-xs font-mono">
          BuildFeed — only builders here.
        </p>
      </footer>
    </div>
  )
}
