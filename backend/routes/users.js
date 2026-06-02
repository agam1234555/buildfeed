import express from 'express'
import { supabase } from '../config/supabase.js'

const router = express.Router()

// ── GET /users/:username — public profile ─────────────────────────────────────
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params

    const { data, error } = await supabase
      .from('users')
      .select(`
        *,
        projects (
          id, name, description, github_url, demo_url,
          stack, stars, forks, status, is_ghost,
          first_commit_at, last_commit_at
        )
      `)
      .eq('github_username', username)
      .single()

    if (error) return res.status(404).json({ error: 'User not found' })

    data.projects = (data.projects || []).sort((a, b) => {
      const order = { active: 0, wip: 1, shipped: 2, abandoned: 3 }
      return (order[a.status] ?? 99) - (order[b.status] ?? 99)
    })

    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' })
  }
})

import { exec } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// ── POST /users/:username/sync ────────────────────────────────────────────────
router.post('/:username/sync', async (req, res) => {
  try {
    const { username } = req.params
    
    // Trigger backend sync via scripts asynchronously
    const backendRoot = path.join(__dirname, '..')
    exec(`node sync_github_data.js ${username} && node sync_commit_activity.js ${username}`, { cwd: backendRoot }, (error, stdout, stderr) => {
      if (error) {
        console.error(`Sync error for ${username}:`, error)
        return res.status(500).json({ error: 'Sync failed' })
      }
      console.log(`Sync success for ${username}:\n`, stdout)
      res.json({ message: `Sync completed for ${username}` })
    })
  } catch (err) {
    res.status(500).json({ error: 'Sync failed' })
  }
})

// ── POST /users/:username/claim ───────────────────────────────────────────────
router.post('/:username/claim', async (req, res) => {
  try {
    const { username } = req.params
    const { personal_email, simulate_success } = req.body

    const { data: user, error: findError } = await supabase
      .from('users')
      .select('id, personal_email')
      .eq('github_username', username)
      .single()

    if (findError) return res.status(404).json({ detail: 'User not found' })

    const { error: updateError } = await supabase
      .from('users')
      .update({ personal_email })
      .eq('id', user.id)

    if (updateError) throw updateError

    res.json({ message: `Profile ${username} successfully claimed!` })
  } catch (err) {
    res.status(500).json({ detail: 'Claim failed' })
  }
})

// ── GET /users/:username/activity — heatmap data ─────────────────────────────
router.get('/:username/activity', async (req, res) => {
  try {
    const { username } = req.params

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('github_username', username)
      .single()

    if (!user) return res.status(404).json({ error: 'User not found' })

    const since = new Date(Date.now() - 365 * 86400000).toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('commit_activity')
      .select('commit_date, commit_count')
      .eq('user_id', user.id)
      .gte('commit_date', since)
      .order('commit_date', { ascending: true })

    if (error) throw error
    res.json(data || [])
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch activity' })
  }
})

// ── GET /users?q= — search ────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { q, stack } = req.query
    if (!q && !stack) return res.json([])

    let query = supabase
      .from('users')
      .select('id, github_username, github_avatar, name, stack, momentum_score')
      .limit(10)

    if (q)     query = query.or(`github_username.ilike.%${q}%,name.ilike.%${q}%`)
    if (stack) query = query.overlaps('stack', [stack])

    const { data, error } = await query
    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Search failed' })
  }
})

export default router
