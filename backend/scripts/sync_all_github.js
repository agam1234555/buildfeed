import { syncAllUsers } from '../services/sync.js'

// Exits with an error when nothing could be synced, so the scheduled job shows up as failed.
try {
  const { success, failed } = await syncAllUsers()
  if (failed > 0 && success === 0) process.exitCode = 1
} catch (err) {
  console.error('[sync_all] Fatal error:', err.message)
  process.exitCode = 1
}
