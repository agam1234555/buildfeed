// sync_github_data.js
// Fetches real repo + activity data for all users in Supabase
// Usage: node sync_github_data.js
// Usage (single user): node sync_github_data.js jain-vansh
// Requires: npm install @supabase/supabase-js dotenv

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
  'Authorization': `Bearer ${GITHUB_TOKEN}`,
  'Accept':        'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent':    'BuildFeed-Sync/1.0',
}

// ── Rate limiting ─────────────────────────────────────────────────────────────
let callCount   = 0
let windowStart = Date.now()

async function ghGet(path) {
  // Reset window every hour
  if (Date.now() - windowStart > 3600000) {
    callCount   = 0
    windowStart = Date.now()
  }
  // Buffer at 4900 to be safe
  if (callCount >= 4900) {
    const wait = 3600000 - (Date.now() - windowStart) + 5000
    console.log(`  Rate limit buffer. Sleeping ${Math.ceil(wait/1000)}s...`)
    await sleep(wait)
    callCount   = 0
    windowStart = Date.now()
  }

  const url = `https://api.github.com${path}`
  try {
    const r = await fetch(url, { headers: GH_HEADERS })
    callCount++
    if (r.status === 200) return await r.json()
    if (r.status === 403) {
      const retry = parseInt(r.headers.get('Retry-After') || '60')
      console.log(`  GitHub 403. Sleeping ${retry}s...`)
      await sleep(retry * 1000)
      return null
    }
    if (r.status === 404) return null
    console.log(`  GitHub ${r.status} on ${path}`)
    return null
  } catch (e) {
    console.log(`  Fetch error: ${e.message}`)
    return null
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

// ── Language colors for stack detection ───────────────────────────────────────
const LANG_MAP = {
  TypeScript: 'TypeScript', JavaScript: 'JavaScript',
  Python: 'Python', Go: 'Go', Rust: 'Rust',
  Java: 'Java', Kotlin: 'Kotlin', 'C++': 'C++',
  'C#': 'C#', Swift: 'Swift', Ruby: 'Ruby',
  PHP: 'PHP', Dart: 'Dart', Shell: 'Shell',
  HTML: 'HTML', CSS: 'CSS', Dockerfile: 'Docker',
}

// ── Sync one user ─────────────────────────────────────────────────────────────
async function syncUser(user) {
  const username = user.github_username
  process.stdout.write(`  @${username.padEnd(28)}`)

  // 1. Fetch GitHub profile
  const profile = await ghGet(`/users/${username}`)
  if (!profile) {
    console.log('NOT FOUND — skipping')
    return
  }

  // 2. Fetch repos (own, not forks, sorted by pushed)
  const reposRaw = await ghGet(
    `/users/${username}/repos?per_page=100&sort=pushed&type=owner`
  )
  const repos = (reposRaw || []).filter(r => !r.fork && !r.archived)

  // 3. Derive stack from languages across top repos
  const langCounts = {}
  for (const repo of repos.slice(0, 20)) {
    const lang = repo.language
    if (lang && LANG_MAP[lang]) {
      langCounts[lang] = (langCounts[lang] || 0) + 1
    }
  }
  const stack = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([lang]) => LANG_MAP[lang])

  // 4. last_commit_at = most recent pushed_at across all repos
  const lastCommitAt = repos.length > 0
    ? repos.reduce((latest, r) => {
        return r.pushed_at > latest ? r.pushed_at : latest
      }, repos[0].pushed_at)
    : null

  // 5. Calc momentum score
  const momentum = calcMomentum(repos)

  // 6. Update user in Supabase
  const { error: userErr } = await supabase
    .from('users')
    .update({
      stack,
      momentum_score:  momentum,
      total_projects:  repos.filter(r => r.stargazers_count > 0 || r.homepage).length,
      last_commit_at:  lastCommitAt,
      last_synced_at:  new Date().toISOString(),
      // update bio + location if GitHub has fresher data
      bio:      profile.bio      || user.bio      || '',
      location: profile.location || user.location || '',
    })
    .eq('id', user.id)

  if (userErr) {
    console.log(`USER UPDATE ERROR: ${userErr.message}`)
    return
  }

  // 7. Upsert repos into projects table
  let projectsUpserted = 0
  for (const repo of repos.slice(0, 30)) {
    // Determine status
    const daysSince = repo.pushed_at
      ? (Date.now() - new Date(repo.pushed_at).getTime()) / 86400000
      : 999

    let status = 'wip'
    if (daysSince > 365)                             status = 'abandoned'
    else if (repo.homepage || repo.has_pages || repo.stargazers_count >= 3) status = 'shipped'
    else if (daysSince < 60)                         status = 'active'

    if (status === 'wip' && daysSince > 60) status = 'paused'

    const { error: projErr } = await supabase
      .from('projects')
      .upsert({
        user_id:       user.id,
        github_repo_id: repo.id,
        name:          repo.name,
        description:   repo.description || '',
        github_url:    repo.html_url,
        demo_url:      repo.homepage    || null,
        stack:         repo.language ? [LANG_MAP[repo.language] || repo.language] : [],
        stars:         repo.stargazers_count,
        forks:         repo.forks_count,
        status,
        is_ghost:      status === 'abandoned',
        last_commit_at: repo.pushed_at,
        first_commit_at: repo.created_at,
      }, { onConflict: 'github_repo_id' })

    if (!projErr) projectsUpserted++
  }

  console.log(`momentum=${String(momentum).padStart(3)}  stack=[${stack.slice(0,3).join(',')}]  repos=${projectsUpserted}`)
}

// ── Momentum calculation (local, no DB function needed) ───────────────────────
function calcMomentum(repos) {
  if (!repos.length) return 0

  // Commits proxy: count repos updated in last 30 / 90 / 365 days
  const now = Date.now()
  const recent30  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 30  * 86400000).length
  const recent90  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 90  * 86400000).length
  const recent365 = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 365 * 86400000).length

  // Recency: days since most recent push
  const lastPush  = repos[0]?.pushed_at ? (now - new Date(repos[0].pushed_at).getTime()) / 86400000 : 999

  let score = 0
  score += Math.min(recent30  * 4, 30)   // up to 30pts — active last month
  score += Math.min(recent90  * 2, 20)   // up to 20pts — active last quarter
  score += Math.min(recent365 * 1, 15)   // up to 15pts — active this year
  score += Math.max(0, 20 - lastPush)    // up to 20pts — recency bonus
  score += Math.min(repos.length / 2, 15) // up to 15pts — repo count

  return Math.min(Math.round(score), 100)
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  let users

  if (SINGLE_USER) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('github_username', SINGLE_USER)
    if (error || !data?.length) {
      console.error(`User @${SINGLE_USER} not found in DB`)
      process.exit(1)
    }
    users = data
    console.log(`Syncing single user: @${SINGLE_USER}\n`)
  } else {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('momentum_score', { ascending: true }) // sync low-score users first
    if (error) { console.error('DB error:', error.message); process.exit(1) }
    users = data
    console.log(`Syncing ${users.length} users...\n`)
  }

  let done = 0, errors = 0
  for (const user of users) {
    try {
      await syncUser(user)
      done++
    } catch (e) {
      console.log(`  ERROR @${user.github_username}: ${e.message}`)
      errors++
    }
    await sleep(300) // 300ms between users = ~200 users/min with token
  }

  console.log(`\nDone. ${done} synced, ${errors} errors.`)
  console.log(`GitHub API calls used: ${callCount}`)
}

run()
