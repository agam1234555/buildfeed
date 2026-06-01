// sync_commit_activity.js
// Populates commit_activity table from GitHub commit API
// Run AFTER sync_github_data.js has populated projects
// Usage: node sync_commit_activity.js
// Usage (single): node sync_commit_activity.js jain-vansh

import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

const GITHUB_TOKEN = process.env.GITHUB_TOKEN
const SINGLE_USER  = process.argv[2] || null

if (!GITHUB_TOKEN) {
  console.error('ERROR: GITHUB_TOKEN missing in .env')
  process.exit(1)
}

const GH_HEADERS = {
  'Authorization':        `Bearer ${GITHUB_TOKEN}`,
  'Accept':               'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent':           'BuildFeed-Sync/1.0',
}

let callCount   = 0
let windowStart = Date.now()

async function ghGet(path, retries = 3) {
  if (Date.now() - windowStart > 3600000) { callCount = 0; windowStart = Date.now() }
  if (callCount >= 4900) {
    const wait = 3600000 - (Date.now() - windowStart) + 5000
    console.log(`  Rate limit. Sleeping ${Math.ceil(wait/1000)}s...`)
    await sleep(wait)
    callCount = 0; windowStart = Date.now()
  }
  try {
    const r = await fetch(`https://api.github.com${path}`, { headers: GH_HEADERS })
    callCount++
    if (r.status === 200) return await r.json()
    if (r.status === 202) {
      // GitHub is computing stats — wait and retry
      if (retries > 0) {
        await sleep(5000)
        return ghGet(path, retries - 1)
      }
      return null
    }
    if (r.status === 403) {
      const retry = parseInt(r.headers.get('Retry-After') || '60')
      await sleep(retry * 1000)
      return null
    }
    return null
  } catch { return null }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

// ── For each repo: fetch weekly commit stats → write to commit_activity ───────
async function syncUserActivity(user) {
  const username = user.github_username
  process.stdout.write(`  @${username.padEnd(28)}`)

  // Get user's projects from DB
  const { data: projects } = await supabase
    .from('projects')
    .select('id, name, last_commit_at')
    .eq('user_id', user.id)
    .order('last_commit_at', { ascending: false })
    .limit(15)

  if (!projects?.length) {
    console.log('no projects — skip')
    return 0
  }

  // Aggregate daily commit counts across all repos
  const dailyMap = {}

  for (const project of projects) {
    // GitHub weekly commit activity endpoint
    // Returns array of 52 weeks, each week has 'days' array [sun,mon,...,sat]
    const stats = await ghGet(`/repos/${username}/${project.name}/stats/commit_activity`)
    await sleep(200)

    if (!Array.isArray(stats)) continue

    // stats = [{week: unix_timestamp, days: [0,0,1,2,...], total: 3}, ...]
    for (const week of stats) {
      const weekStart = new Date(week.week * 1000)
      const days = week.days || []

      days.forEach((count, dayIndex) => {
        if (count === 0) return
        const date = new Date(weekStart)
        date.setDate(date.getDate() + dayIndex)
        const dateStr = date.toISOString().split('T')[0]
        dailyMap[dateStr] = (dailyMap[dateStr] || 0) + count
      })
    }
  }

  if (Object.keys(dailyMap).length === 0) {
    console.log('no commit data')
    return 0
  }

  // Write to commit_activity — upsert daily rows
  const rows = Object.entries(dailyMap).map(([date, count]) => ({
    user_id:      user.id,
    project_id:   null,   // aggregated across all repos
    commit_date:  date,
    commit_count: count,
  }))

  // Delete old rows for this user first to avoid duplicates
  await supabase
    .from('commit_activity')
    .delete()
    .eq('user_id', user.id)

  // Insert in batches of 100
  let inserted = 0
  for (let i = 0; i < rows.length; i += 100) {
    const batch = rows.slice(i, i + 100)
    const { error } = await supabase
      .from('commit_activity')
      .insert(batch)
    if (!error) inserted += batch.length
  }

  console.log(`${inserted} activity rows  (${Object.keys(dailyMap).length} days)  gh_calls=${callCount}`)
  return inserted
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  let users

  if (SINGLE_USER) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('github_username', SINGLE_USER)
    if (!data?.length) { console.error(`@${SINGLE_USER} not in DB`); process.exit(1) }
    users = data
  } else {
    const { data } = await supabase.from('users').select('*')
    users = data || []
  }

  console.log(`Syncing commit activity for ${users.length} users...\n`)

  let totalRows = 0
  for (const user of users) {
    totalRows += await syncUserActivity(user)
    await sleep(500)
  }

  console.log(`\nDone. ${totalRows} total activity rows written.`)
  console.log(`GitHub API calls: ${callCount}`)
}

run()
