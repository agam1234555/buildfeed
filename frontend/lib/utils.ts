import { formatDistanceToNow, parseISO } from 'date-fns'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function timeAgo(dateStr: string | null) {
  if (!dateStr) return ''
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return ''
  }
}

export function truncate(str: string, max = 80) {
  if (!str) return ''
  return str.length > max ? str.slice(0, max) + '…' : str
}

export function getMomentumColor(score: number) {
  if (score >= 80) return '#00e676'
  if (score >= 60) return '#4da6ff'
  if (score >= 40) return '#ffd93d'
  if (score >= 20) return '#ff6b35'
  return '#555555'
}
