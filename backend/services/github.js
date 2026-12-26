import axios from 'axios'
import 'dotenv/config'

const github = axios.create({
  baseURL: 'https://api.github.com',
  headers: {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  }
})

// ─── Rate limits ──────────────────────────────────────────────────────────
export function rateLimitWaitMs(err, now = Date.now()) {
  const res = err.response
  if (!res || ![403, 429].includes(res.status)) return null
  const retryAfter = Number(res.headers['retry-after'])
  if (retryAfter > 0) return retryAfter * 1000
  if (String(res.headers['x-ratelimit-remaining']) !== '0') return null
  return Math.max(0, Number(res.headers['x-ratelimit-reset']) * 1000 - now) + 1000
}

// The nightly job sets GITHUB_WAIT_ON_LIMIT and waits for the limit to reset. The web server never waits.
github.interceptors.response.use(undefined, async err => {
  const wait = rateLimitWaitMs(err)
  if (wait === null || !process.env.GITHUB_WAIT_ON_LIMIT || err.config.waited) throw err
  console.log(`[github] Rate limit reached, waiting ${Math.ceil(wait / 1000)}s`)
  await new Promise(resolve => setTimeout(resolve, wait))
  return github.request({ ...err.config, waited: true })
})

// One unreadable repo counts as empty. A rate limit must stop the sync, or it would save blank data.
function emptyUnlessRateLimited(err) {
  if (rateLimitWaitMs(err) !== null) throw err
  return []
}

// ─── Detect primary stack from repo languages ─────────────────────────────
const STACK_ALIASES = {
  JavaScript: 'JavaScript', TypeScript: 'TypeScript',
  Python: 'Python', Rust: 'Rust', Go: 'Go',
  'C++': 'C++', C: 'C', Java: 'Java', Kotlin: 'Kotlin',
  Swift: 'Swift', Ruby: 'Ruby', PHP: 'PHP',
  HTML: 'HTML', CSS: 'CSS', Shell: 'Shell', Dockerfile: 'Docker'
}

// ─── Detect problem category from repo topics/description ────────────────
const PROBLEM_CATEGORIES = [
  { key: 'devtools', keywords: ['cli', 'tool', 'developer', 'devtool', 'automation', 'script'] },
  { key: 'productivity', keywords: ['productivity', 'task', 'todo', 'focus', 'note', 'calendar'] },
  { key: 'ai-ml', keywords: ['ai', 'ml', 'machine learning', 'llm', 'gpt', 'model', 'inference'] },
  { key: 'web', keywords: ['web', 'website', 'landing', 'saas', 'dashboard', 'app'] },
  { key: 'data', keywords: ['data', 'analytics', 'visualization', 'database', 'pipeline'] },
  { key: 'finance', keywords: ['finance', 'budget', 'money', 'payment', 'crypto', 'trading'] },
  { key: 'health', keywords: ['health', 'fitness', 'workout', 'sleep', 'medical'] },
  { key: 'social', keywords: ['social', 'community', 'chat', 'messaging', 'forum'] },
  { key: 'education', keywords: ['education', 'learn', 'course', 'tutorial', 'quiz'] },
  { key: 'games', keywords: ['game', 'gaming', 'unity', 'godot', 'simulation'] },
]

function detectCategory(repo) {
  const text = `${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase()
  for (const cat of PROBLEM_CATEGORIES) {
    if (cat.keywords.some(kw => text.includes(kw))) return cat.key
  }
  return 'other'
}

// ─── Fetch GitHub user profile ────────────────────────────────────────────
export async function fetchGitHubUser(username) {
  const { data } = await github.get(`/users/${username}`)
  return data
}

// ─── Fetch user repos (filter out forks, sort by pushed) ─────────────────
export async function fetchUserRepos(username) {
  const { data } = await github.get(`/users/${username}/repos`, {
    params: { type: 'owner', sort: 'pushed', per_page: 100 }
  })
  return data.filter(r => !r.fork && !r.archived)
}

// ─── Fetch languages for a repo ───────────────────────────────────────────
export async function fetchRepoLanguages(owner, repo) {
  try {
    const { data } = await github.get(`/repos/${owner}/${repo}/languages`)
    return Object.keys(data)
      .filter(lang => STACK_ALIASES[lang])
      .slice(0, 5)
  } catch (err) {
    return emptyUnlessRateLimited(err)
  }
}

// ─── Fetch commit activity (last 52 weeks) ────────────────────────────────
export async function fetchCommitActivity(owner, repo) {
  try {
    const { data } = await github.get(`/repos/${owner}/${repo}/stats/commit_activity`)
    return data || []
  } catch (err) {
    return emptyUnlessRateLimited(err)
  }
}

// ─── Fetch commits for a repo (last 90 days) ─────────────────────────────
export async function fetchRecentCommits(owner, repo) {
  try {
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()
    const { data } = await github.get(`/repos/${owner}/${repo}/commits`, {
      params: { since, per_page: 100 }
    })
    return data
  } catch (err) {
    return emptyUnlessRateLimited(err)
  }
}

// ─── Full sync: build complete user profile from GitHub ───────────────────
export async function buildUserProfile(username) {
  const ghUser = await fetchGitHubUser(username)
  const repos = await fetchUserRepos(username)

  // Aggregate stack across all repos
  const stackCounts = {}
  const projectData = []

  for (const repo of repos.slice(0, 30)) { // limit to 30 repos
    const languages = await fetchRepoLanguages(username, repo.name)
    languages.forEach(lang => {
      stackCounts[lang] = (stackCounts[lang] || 0) + 1
    })

    const commits = await fetchRecentCommits(username, repo.name)
    const lastCommit = commits[0]?.commit?.author?.date
      ? new Date(commits[0].commit.author.date)
      : repo.pushed_at ? new Date(repo.pushed_at) : null

    // Determine project status
    let status = 'wip'
    const daysSinceCommit = lastCommit
      ? (Date.now() - lastCommit.getTime()) / (1000 * 60 * 60 * 24)
      : 999

    if (daysSinceCommit > 365) status = 'abandoned'
    else if (repo.has_pages || repo.homepage) status = 'shipped'
    else if (daysSinceCommit < 60) status = 'active'

    projectData.push({
      github_repo_id: repo.id,
      name: repo.name,
      description: repo.description,
      github_url: repo.html_url,
      demo_url: repo.homepage || null,
      stack: languages,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      commit_count: commits.length,
      status,
      is_ghost: status === 'abandoned',
      problem_category: detectCategory(repo),
      first_commit_at: repo.created_at,
      last_commit_at: lastCommit?.toISOString() || repo.pushed_at,
    })
  }

  // Top 8 languages by repo count
  const stack = Object.entries(stackCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([lang]) => lang)

  const lastCommitAt = repos[0]?.pushed_at || null

  // Calculate fallback momentum score
  const fallback_momentum = calcMomentum(repos)

  return {
    user: {
      github_id: ghUser.id,
      github_username: ghUser.login,
      github_avatar: ghUser.avatar_url,
      github_url: ghUser.html_url,
      name: ghUser.name,
      bio: ghUser.bio,
      location: ghUser.location,
      website: ghUser.blog,
      email: ghUser.email,
      stack,
      total_projects: projectData.filter(p => p.status === 'shipped').length,
      last_commit_at: lastCommitAt,
      last_synced_at: new Date().toISOString(),
    },
    projects: projectData,
    fallback_momentum
  }
}

// ── Momentum calculation (local JS fallback, repo-based) ──────────────────────
export function calcMomentum(repos) {
  if (!repos || !repos.length) return 0

  const now = Date.now()
  const recent30  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 30  * 86400000).length
  const recent90  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 90  * 86400000).length
  const recent365 = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 365 * 86400000).length

  const lastPush  = repos[0]?.pushed_at ? (now - new Date(repos[0].pushed_at).getTime()) / 86400000 : 999

  let score = 0
  score += Math.min(recent30  * 4, 30)   // up to 30pts — active last month
  score += Math.min(recent90  * 2, 20)   // up to 20pts — active last quarter
  score += Math.min(recent365 * 1, 15)   // up to 15pts — active this year
  score += Math.max(0, 20 - lastPush)    // up to 20pts — recency bonus
  score += Math.min(repos.length / 2, 15) // up to 15pts — repo count

  return Math.min(Math.round(score), 100)
}
