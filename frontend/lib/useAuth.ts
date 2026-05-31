'use client'
import { useState, useEffect } from 'react'
import { authApi } from '@/services/api'

interface AuthUser {
  id: string
  github_username: string
  github_avatar: string
  name: string
  momentum_score: number
  is_claimed: boolean
}

export function useAuth() {
  const [user, setUser]       = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const userId = localStorage.getItem('buildfeed_user_id')
    if (!userId) { setLoading(false); return }

    authApi.getMe()
      .then(data => setUser(data))
      .catch(() => {
        localStorage.removeItem('buildfeed_user_id')
        localStorage.removeItem('buildfeed_username')
      })
      .finally(() => setLoading(false))
  }, [])

  function logout() {
    localStorage.removeItem('buildfeed_user_id')
    localStorage.removeItem('buildfeed_username')
    setUser(null)
  }

  return { user, loading, logout }
}
