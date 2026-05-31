interface Props {
  score: number
  size?: 'sm' | 'md'
  showLabel?: boolean
}

function getColor(score: number) {
  if (score >= 80) return '#00e676'
  if (score >= 60) return '#4da6ff'
  if (score >= 40) return '#ffd93d'
  if (score >= 20) return '#ff6b35'
  return '#555555'
}

function getLabel(score: number) {
  if (score >= 80) return 'on fire'
  if (score >= 60) return 'active'
  if (score >= 40) return 'building'
  if (score >= 20) return 'slow'
  return 'quiet'
}

export default function MomentumScore({ score, size = 'md', showLabel = true }: Props) {
  const color = getColor(score)
  const label = getLabel(score)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={`font-mono font-bold ${size === 'sm' ? 'text-base' : 'text-xl'}`}
          style={{ color }}
        >
          {score}
          <span className="text-t3 font-normal text-xs">/100</span>
        </span>
        {showLabel && (
          <span className="text-[10px] font-mono" style={{ color }}>
            {label}
          </span>
        )}
      </div>
      <div className="h-[3px] rounded-full bg-[#222]">
        <div
          className="h-[3px] rounded-full transition-all duration-700"
          style={{ width: `${score}%`, background: color, boxShadow: `0 0 6px ${color}55` }}
        />
      </div>
    </div>
  )
}
