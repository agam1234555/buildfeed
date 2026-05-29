import { supabase } from '../config/supabase.js'
import { buildUserProfile } from './github.js'
import { updateMomentumScore } from './momentum.js'

export async function syncUser(githubUsername) {
  console.log(`[sync] Starting sync for ${githubUsername}`)

  // Build profile from GitHub
  const { user, projects } = await buildUserProfile(githubUsername)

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

  // Recalculate momentum
  const score = await updateMomentumScore(userId)

  console.log(`[sync] Done for ${githubUsername} — score: ${score}`)
  return { user: upsertedUser, projectCount: projects.length, score }
}
