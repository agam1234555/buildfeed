import { supabase } from '../config/supabase.js'
import { syncUser } from '../services/sync.js'

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function run() {
  console.log('[sync_all] Fetching users from database...')
  const { data: users, error } = await supabase
    .from('users')
    .select('github_username')

  if (error) {
    console.error('Failed to fetch users:', error.message)
    process.exit(1)
  }

  console.log(`[sync_all] Found ${users.length} users to sync.`)

  let success = 0
  let failed = 0

  for (let i = 0; i < users.length; i++) {
    const username = users[i].github_username
    console.log(`[sync_all] (${i + 1}/${users.length}) Syncing @${username}...`)
    try {
      await syncUser(username)
      success++
    } catch (err) {
      console.error(`[sync_all] Error syncing @${username}:`, err.message)
      failed++
    }
    // Sleep for 2 seconds to avoid GitHub rate limits
    if (i < users.length - 1) {
      await sleep(2000)
    }
  }

  console.log(`\n[sync_all] Sync complete.`)
  console.log(`  Success: ${success}`)
  console.log(`  Failed:  ${failed}`)
}

run().catch(err => {
  console.error('[sync_all] Fatal error:', err.message)
  process.exit(1)
})
