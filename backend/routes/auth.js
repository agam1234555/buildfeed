import express from 'express'
import axios from 'axios'
import { supabase } from '../config/supabase.js'
import { sendAdminClaimNotification, sendWelcomeEmail } from '../services/email.js'
import 'dotenv/config'

const router = express.Router()

const GITHUB_CLIENT_ID     = process.env.GITHUB_CLIENT_ID
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET
const FRONTEND_URL         = process.env.FRONTEND_URL || 'http://localhost:3000'

// ── Step 1: Redirect to GitHub OAuth ─────────────────────────────────────────
router.get('/github', (req, res) => {
  const params = new URLSearchParams({
    client_id:    GITHUB_CLIENT_ID,
    redirect_uri: `${process.env.BACKEND_URL || 'http://localhost:3001'}/auth/github/callback`,
    scope:        'read:user user:email',
  })
  res.redirect(`https://github.com/login/oauth/authorize?${params}`)
})

// ── Step 2: GitHub OAuth callback ─────────────────────────────────────────────
router.get('/github/callback', async (req, res) => {
  const { code } = req.query
  if (!code) return res.redirect(`${FRONTEND_URL}/login?error=no_code`)

  try {
    // Exchange code for access token
    const tokenRes = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id:     GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
      },
      { headers: { Accept: 'application/json' } }
    )

    const accessToken = tokenRes.data.access_token
    if (!accessToken) throw new Error('No access token')

    // Fetch GitHub user with their token
    const { data: ghUser } = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
      }
    })

    // GitHub often hides the email if it's private. Fetch the primary email explicitly.
    let userEmail = ghUser.email
    if (!userEmail) {
      try {
        const { data: emails } = await axios.get('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github+json',
          }
        })
        const primaryEmail = emails.find(e => e.primary)
        userEmail = primaryEmail ? primaryEmail.email : null
      } catch (err) {
        console.error('Failed to fetch github emails:', err.message)
      }
    }

    const username = ghUser.login.toLowerCase()

    // Check if user exists in DB
    let { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .ilike('github_username', username)
      .single()

    if (existingUser) {
      // User found — mark as claimed
      const { data: updatedUser } = await supabase
        .from('users')
        .update({
          is_claimed:     true,
          claimed_at:     new Date().toISOString(),
          github_avatar:  ghUser.avatar_url,
          bio:            ghUser.bio      || existingUser.bio,
          location:       ghUser.location || existingUser.location,
          website:        ghUser.blog     || existingUser.website,
          last_synced_at: new Date().toISOString(),
        })
        .eq('id', existingUser.id)
        .select()
        .single()

      // Send emails async — don't block redirect
      const claimed = updatedUser || existingUser
      sendAdminClaimNotification(claimed).catch(console.error)
      sendWelcomeEmail(claimed, userEmail).catch(console.error)

      return res.redirect(
        `${FRONTEND_URL}/auth/callback?user_id=${existingUser.id}&username=${username}&status=claimed`
      )
    }

    // User NOT in DB — create fresh profile from GitHub data
    const newUser = {
      github_username: username,
      github_avatar:   ghUser.avatar_url,
      github_url:      ghUser.html_url,
      name:            ghUser.name        || username,
      bio:             ghUser.bio         || '',
      location:        ghUser.location    || '',
      website:         ghUser.blog        || '',
      stack:           [],
      momentum_score:  0,
      total_projects:  0,
      public_repos:    ghUser.public_repos || 0,
      followers:       ghUser.followers    || 0,
      is_claimed:      true,
      claimed_at:      new Date().toISOString(),
      last_synced_at:  new Date().toISOString(),
    }

    const { data: createdUser, error: createErr } = await supabase
      .from('users')
      .insert(newUser)
      .select()
      .single()

    if (createErr) throw createErr

    // Send emails + trigger sync async
    sendAdminClaimNotification(createdUser).catch(console.error)
    sendWelcomeEmail(createdUser, userEmail).catch(console.error)
    triggerSync(username).catch(console.error)

    return res.redirect(
      `${FRONTEND_URL}/auth/callback?user_id=${createdUser.id}&username=${username}&status=created`
    )

  } catch (err) {
    console.error('[auth] callback error:', err.message)
    res.redirect(`${FRONTEND_URL}/auth/callback?error=auth_failed`)
  }
})

// ── Background sync for new users ─────────────────────────────────────────────
async function triggerSync(username) {
  const GH_HEADERS = {
    'Authorization':        `Bearer ${process.env.GITHUB_TOKEN}`,
    'Accept':               'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent':           'BuildFeed-Sync/1.0',
  }

  // Fetch repos
  const reposRes = await axios.get(
    `https://api.github.com/users/${username}/repos?per_page=100&sort=pushed&type=owner`,
    { headers: GH_HEADERS }
  )
  const repos = reposRes.data.filter(r => !r.fork && !r.archived)

  // Derive stack
  const langCounts = {}
  for (const repo of repos.slice(0, 20)) {
    if (repo.language) langCounts[repo.language] = (langCounts[repo.language] || 0) + 1
  }
  const stack = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([lang]) => lang)

  const lastCommitAt = repos[0]?.pushed_at || null

  // Momentum score
  const now = Date.now()
  const r30  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 30  * 86400000).length
  const r90  = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 90  * 86400000).length
  const r365 = repos.filter(r => r.pushed_at && (now - new Date(r.pushed_at).getTime()) < 365 * 86400000).length
  const lastPush = repos[0]?.pushed_at ? (now - new Date(repos[0].pushed_at).getTime()) / 86400000 : 999
  const momentum = Math.min(
    Math.round(Math.min(r30*4,30) + Math.min(r90*2,20) + Math.min(r365,15) + Math.max(0,20-lastPush) + Math.min(repos.length/2,15)),
    100
  )

  // Update user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .ilike('github_username', username)
    .single()

  if (!user) return

  await supabase.from('users').update({
    stack,
    momentum_score:  momentum,
    total_projects:  repos.filter(r => r.stargazers_count > 0 || r.homepage).length,
    last_commit_at:  lastCommitAt,
    last_synced_at:  new Date().toISOString(),
  }).eq('id', user.id)

  // Upsert projects
  for (const repo of repos.slice(0, 30)) {
    const daysSince = repo.pushed_at
      ? (now - new Date(repo.pushed_at).getTime()) / 86400000
      : 999

    let status = 'wip'
    if (daysSince > 365)                                           status = 'abandoned'
    else if (repo.homepage || repo.has_pages || repo.stargazers_count >= 3) status = 'shipped'
    else if (daysSince < 60)                                       status = 'active'
    else if (daysSince > 60)                                       status = 'paused'

    await supabase.from('projects').upsert({
      user_id:        user.id,
      github_repo_id: repo.id,
      name:           repo.name,
      description:    repo.description || '',
      github_url:     repo.html_url,
      demo_url:       repo.homepage    || null,
      stack:          repo.language    ? [repo.language] : [],
      stars:          repo.stargazers_count,
      forks:          repo.forks_count,
      status,
      is_ghost:       status === 'abandoned',
      last_commit_at: repo.pushed_at,
      first_commit_at:repo.created_at,
    }, { onConflict: 'github_repo_id' })
  }

  console.log(`[sync] Background sync done for @${username} — momentum: ${momentum}`)
}

// ── GET /auth/me ──────────────────────────────────────────────────────────────
router.get('/me', async (req, res) => {
  const userId = req.headers['x-user-id']
  if (!userId) return res.status(401).json({ error: 'Not authenticated' })

  const { data, error } = await supabase
    .from('users')
    .select('id, github_username, github_avatar, name, momentum_score, is_claimed')
    .eq('id', userId)
    .single()

  if (error) return res.status(404).json({ error: 'User not found' })
  res.json(data)
})

export default router
