// Checks and filters for data that crosses the public API.

// GitHub's own rule: letters, digits and single hyphens, at most 39 characters. Underscores appear in some
// enterprise-managed accounts. Nothing here can be read as a URL, a shell command or a database filter.
const USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,38})$/
export const isUsername = (s) => typeof s === 'string' && USERNAME.test(s)

/** Express param handler: rejects anything that cannot be a GitHub username. */
export function checkUsername(req, res, next, username) {
  if (!isUsername(username)) return res.status(400).json({ error: 'Invalid username' })
  next()
}

/** Makes free text safe inside a Supabase `.or()` filter, where commas, brackets and quotes have meaning. */
export const searchTerm = (s) => String(s ?? '').replace(/[^\p{L}\p{N} _-]/gu, ' ').trim().slice(0, 60)

/** Whole number between min and max, or the fallback. */
export function intBetween(value, fallback, min, max) {
  const n = Number.parseInt(value, 10)
  return Number.isNaN(n) ? fallback : Math.min(Math.max(n, min), max)
}

// The users table also holds private fields (personal email, registration number). Only these may leave the server.
const PUBLIC_FIELDS = [
  'id', 'github_username', 'github_avatar', 'github_url', 'name', 'bio', 'location', 'website', 'stack',
  'momentum_score', 'total_projects', 'last_commit_at', 'last_synced_at', 'is_claimed', 'is_founder', 'projects',
]
export const publicUser = (row) => Object.fromEntries(PUBLIC_FIELDS.filter((k) => k in row).map((k) => [k, row[k]]))
