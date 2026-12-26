import { supabase } from '../config/supabase.js'
import { buildUserProfile } from './github.js'
import { updateMomentumScore } from './momentum.js'
import { isUsername } from '../lib/validate.js'

export async function syncUser(githubUsername) {
  if (!isUsername(githubUsername)) throw new Error('Invalid GitHub username')
  console.log(`[sync] Starting sync for ${githubUsername}`)

  // Build profile from GitHub
  const { user, projects, fallback_momentum } = await buildUserProfile(githubUsername)

  // Upsert user
  const { data: upsertedUser, error: userError } = await supabase
    .from('users')
    .upsert(user, { onConflict: 'github_id' })
    .select()
    .single()

  if (userError) throw userError

  const userId = upsertedUser.id

  // Upsert projects
  for (const project of projects) {
    const { error: projectError } = await supabase
      .from('projects')
      .upsert(
        { ...project, user_id: userId },
        { onConflict: 'github_repo_id' }
      )

    if (projectError) {
      console.error(`[sync] Project upsert failed: ${project.name}`, projectError.message)
    }
  }

  // Update commit activity in the database using the existing script
  try {
    const { execFile } = await import('child_process')
    const { promisify } = await import('util')
    const execFileAsync = promisify(execFile) // no shell, so a username can never be run as a command
    const path = await import('path')
    const { fileURLToPath } = await import('url')
    const backendRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
    
    await execFileAsync(process.execPath, ['sync_commit_activity.js', githubUsername], { cwd: backendRoot })
  } catch (err) {
    console.error(`[sync] Failed to sync commit activity for ${githubUsername}:`, err.message)
  }

  // Recalculate momentum
  const score = await updateMomentumScore(userId, fallback_momentum)

  console.log(`[sync] Done for ${githubUsername} — score: ${score}`)
  return { user: upsertedUser, projectCount: projects.length, score }
}

export async function syncAllUsers() {
  console.log('[sync_all] Fetching users from database...')
  const { data: users, error } = await supabase
    .from('users')
    .select('github_username')
    .order('last_synced_at', { ascending: true, nullsFirst: true }) // oldest first, so a cut-off run resumes where it stopped

  if (error) throw new Error(`Could not read users: ${error.message}`)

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
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  console.log(`\n[sync_all] Sync complete. Success: ${success}, Failed: ${failed}`)
  return { success, failed }
}
