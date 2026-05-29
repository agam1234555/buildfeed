import { supabase } from '../config/supabase.js'

// ─── Calculate and update momentum score for a user ───────────────────────
export async function updateMomentumScore(userId) {
  // Call the Supabase function
  const { data, error } = await supabase
    .rpc('calculate_momentum', { p_user_id: userId })

  if (error) throw error

  const score = data || 0

  // Update user score
  await supabase
    .from('users')
    .update({ momentum_score: score })
    .eq('id', userId)

  // Log to history
  await supabase
    .from('momentum_history')
    .insert({ user_id: userId, score })

  return score
}

// ─── Recalculate scores for all users (run via cron) ─────────────────────
export async function recalculateAllScores() {
  const { data: users, error } = await supabase
    .from('users')
    .select('id')

  if (error) throw error

  const results = []
  for (const user of users) {
    try {
      const score = await updateMomentumScore(user.id)
      results.push({ id: user.id, score })
    } catch (err) {
      console.error(`Failed score update for ${user.id}:`, err.message)
    }
  }

  return results
}
