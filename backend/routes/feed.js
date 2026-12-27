import express from 'express'
import { supabase } from '../config/supabase.js'
import { cachedJson } from '../lib/cache.js'
import { allRows } from '../lib/pages.js'
import { intBetween, searchTerm } from '../lib/validate.js'

const router = express.Router()
const FEED_SECONDS = 60
const COUNTS_SECONDS = 300

async function loadFeed({ sort, stack, category, search, page, limit }) {
  const offset = (page - 1) * limit

  let query = supabase
    .from('users')
    .select(`
      id, github_username, github_avatar, github_url,
      name, bio, location, stack, momentum_score,
      total_projects, last_commit_at, is_claimed,
      projects (
        id, name, description, github_url, demo_url,
        stack, stars, status, last_commit_at, problem_category
      )
    `, { count: 'exact' })

  // Filter by stack
  if (stack) {
    const stacks = stack.split(',').map(s => s.trim())
    query = query.overlaps('stack', stacks)
  }

  // Filter by search
  if (search) {
    query = query.or(`github_username.ilike.%${search}%,name.ilike.%${search}%`)
  }

  // Sort
  switch (sort) {
    case 'recent':
      query = query.order('last_commit_at', { ascending: false, nullsFirst: false })
      break
    case 'shipped':
      query = query.order('total_projects', { ascending: false })
      break
    default: // momentum
      query = query.order('momentum_score', { ascending: false })
  }

  // Many builders share a score. Without a tie-break, a builder can appear on two pages or on none.
  query = query.order('id').range(offset, offset + limit - 1)

  const { data, error, count } = await query
  if (error) throw error

  // Filter by category (done in JS since it's a nested filter)
  let filtered = data
  if (category) {
    filtered = data.filter(user =>
      user.projects?.some(p => p.problem_category === category)
    )
  }

  return {
    users: filtered,
    total: count,
    page,
    limit,
    hasMore: offset + limit < count
  }
}

// ─── GET /feed — main builder feed ───────────────────────────────────────
// Query params:
//   sort: momentum | recent | shipped (default: momentum)
//   stack: comma-separated (e.g. "TypeScript,Rust")
//   category: devtools | ai-ml | productivity | etc
//   page: number (default: 1)
//   limit: number (default: 20)
router.get('/', async (req, res) => {
  try {
    const {
      sort = 'momentum',
      stack,
      category
    } = req.query
    const search = searchTerm(req.query.search)
    const page = intBetween(req.query.page, 1, 1, 100000)
    const limit = intBetween(req.query.limit, 20, 1, 5000)
    // Large lists are not kept: one is about a megabyte
    const key = `feed:${JSON.stringify([sort, stack, category, search, page, limit])}`
    const load = () => loadFeed({ sort, stack, category, search, page, limit })
    res.type('json').send(limit > 100 ? JSON.stringify(await load()) : await cachedJson(key, FEED_SECONDS, load))
  } catch (err) {
    console.error('[feed] Error:', err.message)
    res.status(500).json({ error: 'Failed to fetch feed' })
  }
})

// ─── GET /feed/trending — most momentum gained in last 7 days ─────────────
router.get('/trending', async (req, res) => {
  try {
    // Users who committed most in last 7 days
    const { data, error } = await supabase
      .from('users')
      .select(`
        id, github_username, github_avatar, name,
        stack, momentum_score, last_commit_at,
        projects (id, name, status, last_commit_at)
      `)
      .gte('last_commit_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('momentum_score', { ascending: false })
      .limit(10)

    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trending' })
  }
})

// ─── GET /feed/categories — available problem categories with counts ───────
async function loadCategories() {
  const rows = await allRows(() => supabase.from('projects').select('problem_category').not('problem_category', 'is', null).order('id'))
  const counts = {}
  for (const { problem_category: key } of rows) counts[key] = (counts[key] || 0) + 1
  return Object.entries(counts)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
}

router.get('/categories', async (req, res) => {
  try {
    res.type('json').send(await cachedJson('categories', COUNTS_SECONDS, loadCategories))
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' })
  }
})

// ─── GET /feed/stats — global user statistics ───────────────────────────────
// Counted by the database. Reading the rows here would stop at 1,000 users.
async function loadStats() {
  const count = async (filter = (q) => q) => {
    const { count: n, error } = await filter(supabase.from('users').select('id', { count: 'exact', head: true }))
    if (error) throw error
    return n
  }
  const [verified, onFire, active, total] = await Promise.all([
    count((q) => q.eq('is_claimed', true)),
    count((q) => q.gte('momentum_score', 80)),
    count((q) => q.gte('momentum_score', 60)),
    count(),
  ])
  return { verified, onFire, active, total }
}

router.get('/stats', async (req, res) => {
  try {
    res.type('json').send(await cachedJson('stats', COUNTS_SECONDS, loadStats))
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' })
  }
})

export default router
