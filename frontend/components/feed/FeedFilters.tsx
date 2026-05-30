'use client'
import { Flame, Clock, Package } from 'lucide-react'

interface Props {
  sort: string
  onSort: (s: string) => void
}

const SORTS = [
  { key: 'momentum', label: 'Momentum', Icon: Flame  },
  { key: 'recent',   label: 'Recent',   Icon: Clock   },
  { key: 'shipped',  label: 'Repos',    Icon: Package },
]

export default function FeedFilters({ sort, onSort }: Props) {
  return (
    <div className="flex items-center gap-1.5">
      {SORTS.map(({ key, label, Icon }) => (
        <button
          key={key}
          onClick={() => onSort(key)}
          className={`pill flex items-center gap-1.5 ${sort === key ? 'pill-active' : 'pill-passive'}`}
        >
          <Icon size={11} />
          {label}
        </button>
      ))}
    </div>
  )
}
