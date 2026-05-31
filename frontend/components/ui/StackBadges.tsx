const COLORS: Record<string, [string, string]> = {
  TypeScript:  ['#3178c6', 'rgba(49,120,198,0.12)'],
  JavaScript:  ['#f7df1e', 'rgba(247,223,30,0.12)'],
  Python:      ['#3572a5', 'rgba(53,114,165,0.12)'],
  React:       ['#61dafb', 'rgba(97,218,251,0.12)'],
  'Next.js':   ['#f0f0f0', 'rgba(240,240,240,0.08)'],
  'Node.js':   ['#68a063', 'rgba(104,160,99,0.12)'],
  Go:          ['#00add8', 'rgba(0,173,216,0.12)'],
  Rust:        ['#dea584', 'rgba(222,165,132,0.12)'],
  Java:        ['#b07219', 'rgba(176,114,25,0.12)'],
  Kotlin:      ['#a97bff', 'rgba(169,123,255,0.12)'],
  Flutter:     ['#54c5f8', 'rgba(84,197,248,0.12)'],
  'C++':       ['#f34b7d', 'rgba(243,75,125,0.12)'],
  'C#':        ['#178600', 'rgba(23,134,0,0.12)'],
  Docker:      ['#384d54', 'rgba(56,77,84,0.25)'],
  ML:          ['#b388ff', 'rgba(179,136,255,0.12)'],
  TensorFlow:  ['#ff6f00', 'rgba(255,111,0,0.12)'],
  PyTorch:     ['#ee4c2c', 'rgba(238,76,44,0.12)'],
  MongoDB:     ['#47a248', 'rgba(71,162,72,0.12)'],
  PostgreSQL:  ['#336791', 'rgba(51,103,145,0.12)'],
  Vue:         ['#4fc08d', 'rgba(79,192,141,0.12)'],
  Django:      ['#092e20', 'rgba(9,46,32,0.35)'],
  Flask:       ['#f0f0f0', 'rgba(240,240,240,0.08)'],
  Angular:     ['#dd1b16', 'rgba(221,27,22,0.12)'],
}

export default function StackBadges({ stack, max = 6 }: { stack: string[]; max?: number }) {
  const visible   = stack.slice(0, max)
  const remaining = stack.length - max

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map(tech => {
        const [color, bg] = COLORS[tech] || ['#888', 'rgba(136,136,136,0.1)']
        return (
          <span
            key={tech}
            className="tag"
            style={{ color, background: bg, borderColor: `${color}40` }}
          >
            {tech}
          </span>
        )
      })}
      {remaining > 0 && (
        <span className="tag text-t3 border-[#2a2a2a] bg-[#1a1a1a]">+{remaining}</span>
      )}
    </div>
  )
}
