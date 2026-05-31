'use client'
import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Zap, CheckCircle, AlertCircle } from 'lucide-react'

function AuthCallbackContent() {
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const userId   = params.get('user_id')
    const username = params.get('username')
    const status   = params.get('status')
    const error    = params.get('error')

    if (error) {
      setTimeout(() => router.replace('/feed?error=auth_failed'), 2000)
      return
    }

    if (userId && username) {
      localStorage.setItem('buildfeed_user_id', userId)
      localStorage.setItem('buildfeed_username', username)
      // Redirect to their profile
      setTimeout(() => router.replace(`/profile/${username}`), 1500)
    } else {
      router.replace('/feed')
    }
  }, [params, router])

  const error    = params.get('error')
  const status   = params.get('status')
  const username = params.get('username')

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="text-center space-y-4 max-w-sm">
        {error ? (
          <>
            <AlertCircle size={32} className="text-orange mx-auto" />
            <p className="font-mono text-sm text-t1">Authentication failed.</p>
            <p className="font-mono text-xs text-t2">Redirecting back to feed...</p>
          </>
        ) : status === 'claimed' ? (
          <>
            <CheckCircle size={32} className="text-green mx-auto" />
            <p className="font-mono text-sm text-t1">
              Profile claimed, <span className="text-green">@{username}</span>
            </p>
            <p className="font-mono text-xs text-t2">Taking you to your profile...</p>
          </>
        ) : status === 'created' ? (
          <>
            <Zap size={32} className="text-green mx-auto animate-pulse" />
            <p className="font-mono text-sm text-t1">
              Welcome, <span className="text-green">@{username}</span>
            </p>
            <p className="font-mono text-xs text-t2">
              Syncing your GitHub data...
            </p>
            <p className="font-mono text-[10px] text-t3">
              This takes a few seconds
            </p>
          </>
        ) : (
          <>
            <Zap size={32} className="text-green mx-auto animate-pulse" />
            <p className="font-mono text-sm text-t2">Connecting...</p>
          </>
        )}
      </div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <Zap size={32} className="text-green mx-auto animate-pulse" />
          <p className="font-mono text-sm text-t2">Connecting...</p>
        </div>
      </div>
    }>
      <AuthCallbackContent />
    </Suspense>
  )
}
