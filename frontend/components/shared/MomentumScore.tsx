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
    <div className="flex flex-col gap-1 w-full">
      <div className="flex items-baseline justify-between gap-1">
        <span
          className={`font-mono font-bold leading-none ${size === 'sm' ? 'text-base' : 'text-xl'}`}
          style={{ color }}
        >
          {score}
          <span className="text-t3 font-normal text-[10px]">/100</span>
        </span>
        {showLabel && (
          <span className="text-[9px] font-mono shrink-0" style={{ color }}>
            {label}
          </span>
        )}
      </div>
      <div className="h-[2px] rounded-full bg-[#222] w-full">
        <div
          className="h-[2px] rounded-full transition-all duration-700"
          style={{ width: `${score}%`, background: color }}
        />
      </div>
    </div>
  )
}
