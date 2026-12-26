import cron from 'node-cron'
import { app } from './app.js'
import { recalculateAllScores } from './services/momentum.js'
import { syncAllUsers } from './services/sync.js'

const PORT = process.env.PORT || 3001

// ─── Cron: recalculate momentum scores every 6 hours ─────────────────────
cron.schedule('0 */6 * * *', async () => {
  console.log('[cron] Recalculating momentum scores...')
  try {
    const results = await recalculateAllScores()
    console.log(`[cron] Updated ${results.length} users`)
  } catch (err) {
    console.error('[cron] Failed:', err.message)
  }
})

// ─── Cron: sync all GitHub data once a day at midnight ───────────────────
cron.schedule('0 0 * * *', async () => {
  console.log('[cron] Syncing all GitHub users...')
  try {
    await syncAllUsers()
    console.log('[cron] Finished syncing all users')
  } catch (err) {
    console.error('[cron] Failed GitHub sync:', err.message)
  }
})

app.listen(PORT, () => {
  console.log(`
  ┌─────────────────────────────────┐
  │  BuildFeed API running          │
  │  http://localhost:${PORT}           │
  └─────────────────────────────────┘
  `)
})
