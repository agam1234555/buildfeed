// sync_commit_activity.js
// Populates commit_activity table from GitHub GraphQL API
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

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

let callCount = 0;

async function getCommitActivity(username) {
  const query = `
    {
      user(login: "${username}") {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        'Authorization': `bearer ${GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'BuildFeed-Sync/1.0'
      },
      body: JSON.stringify({ query })
    });
    callCount++;
    const json = await res.json();
    
    if (json.errors) {
      console.log(`  GraphQL error for ${username}: ${json.errors[0].message}`);
      return null;
    }
    
    return json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  } catch (err) {
    console.log(`  Fetch error for ${username}: ${err.message}`);
    return null;
  }
}

async function syncUserActivity(user) {
  const username = user.github_username
  process.stdout.write(`  @${username.padEnd(28)}`)

  const weeks = await getCommitActivity(username)
  if (!weeks) {
    console.log('no commit data found')
    return 0
  }

  const rows = [];
  
  for (const week of weeks) {
    for (const day of week.contributionDays) {
      if (day.contributionCount > 0) {
        rows.push({
          user_id: user.id,
          project_id: null,
          commit_date: day.date,
          commit_count: day.contributionCount,
        });
      }
    }
  }

  if (rows.length === 0) {
    console.log('0 commits in the last year')
    
    await supabase
      .from('commit_activity')
      .delete()
      .eq('user_id', user.id)
      
    return 0
  }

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

  console.log(`${inserted} activity days found`)
  return inserted
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  let users

  if (SINGLE_USER) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .ilike('github_username', SINGLE_USER)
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
    await sleep(200) // Sleep slightly to avoid GraphQL rate limits
  }

  console.log(`\nDone. ${totalRows} total activity days written.`)
  console.log(`GitHub API calls: ${callCount}`)
}

run()
