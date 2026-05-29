// import_srm_data.js — V2 (with reg_no + enrichment fields)
// Usage: node import_srm_data.js SRM_V4_HIGH.csv
// Requires: npm install @supabase/supabase-js csv-parse dotenv

import { createClient } from '@supabase/supabase-js'
import { parse } from 'csv-parse/sync'
import fs from 'fs'
import path from 'path'
import 'dotenv/config'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

const CSV_FILE = process.argv[2]
if (!CSV_FILE) {
  console.error('Usage: node import_srm_data.js SRM_V4_HIGH.csv')
  process.exit(1)
}

const records = parse(fs.readFileSync(CSV_FILE), {
  columns: true,
  skip_empty_lines: true,
  trim: true,
})

console.log(`Loaded ${records.length} records from ${path.basename(CSV_FILE)}`)

function clean(val) {
  if (!val || val === 'nan' || val === 'None' || val === '') return null
  return val
}

function cleanInt(val) {
  const n = parseInt(val)
  return isNaN(n) ? 0 : n
}

function cleanFloat(val) {
  const n = parseFloat(val)
  return isNaN(n) ? 0.0 : n
}

const LANG_KEYWORDS = {
  python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript',
  react: 'React', 'node.js': 'Node.js', nodejs: 'Node.js',
  golang: 'Go', rust: 'Rust', java: 'Java', kotlin: 'Kotlin',
  flutter: 'Flutter', 'c++': 'C++', cpp: 'C++', 'c#': 'C#',
  django: 'Django', flask: 'Flask', 'next.js': 'Next.js', nextjs: 'Next.js',
  vue: 'Vue', angular: 'Angular', docker: 'Docker',
  ml: 'ML', tensorflow: 'TensorFlow', pytorch: 'PyTorch',
  mongodb: 'MongoDB', postgres: 'PostgreSQL', mysql: 'MySQL',
}

function inferStack(bio) {
  if (!bio) return []
  const lower = bio.toLowerCase()
  const found = new Set()
  for (const [kw, lang] of Object.entries(LANG_KEYWORDS)) {
    if (lower.includes(kw)) found.add(lang)
  }
  return [...found].slice(0, 8)
}

async function getGithubUserId(username) {
  const headers = { 'User-Agent': 'BuildFeed-Import' };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(`https://api.github.com/users/${username}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.statusText}`);
  }
  const data = await res.json();
  return data.id;
}

async function run() {
  const { data: existingUsers } = await supabase.from('users').select('github_username, github_id')
  const existingUsernames = new Set((existingUsers || []).map(u => u.github_username.toLowerCase()))
  const existingIds = new Set((existingUsers || []).map(u => u.github_id))

  let inserted = 0
  let skipped = 0
  let errors = []

  for (const row of records) {
    let github_username = clean(row.github_username); if (!github_username && row.github_url) { const match = row.github_url.match(/github\.com\/([^/]+)/); if (match) github_username = match[1]; } if (!github_username && row.github_display_name) github_username = clean(row.github_display_name);
    if (!github_username) { skipped++; continue }
    if (existingUsernames.has(github_username.toLowerCase())) {
      skipped++;
      continue;
    }

    const bio = clean(row.github_bio) || ''
    const score = cleanFloat(row.github_score)

    let github_id;
    try {
      github_id = (await getGithubUserId(github_username)).toString();
      // Sleep slightly to avoid aggressive rate-limits
      await new Promise(r => setTimeout(r, 100));
    } catch (err) {
      errors.push({ github_username, error: `Failed to fetch github id: ${err.message}` });
      continue;
    }

    if (existingIds.has(github_id)) {
      skipped++;
      continue;
    }

    const userPayload = {
      github_id,
      github_username,
      github_avatar: `https://avatars.githubusercontent.com/${github_username}`,
      github_url: `https://github.com/${github_username}`,
      name: clean(row.github_display_name) || clean(row.name) || github_username,
      bio,
      stack: inferStack(bio),
      momentum_score: Math.round(score * 100),
      total_projects: 0,
      reg_no: clean(row.reg_no),
      personal_email: clean(row.personal_email),
      enrichment_tier: clean(row.tier) || 'HIGH',
      enrichment_score: score,
      last_synced_at: new Date().toISOString(),
    }

    const { data: user, error: userErr } = await supabase
      .from('users')
      .upsert(userPayload, { onConflict: 'github_id' })
      .select('id')
      .single()

    if (userErr) {
      errors.push({ github_username, error: userErr.message })
      continue
    }

    inserted++
    process.stdout.write(`\r  ${inserted}/${records.length} — @${github_username.padEnd(25)}`)
  }

  console.log(`\n\nDone.`)
  console.log(`  Inserted/updated : ${inserted}`)
  console.log(`  Skipped          : ${skipped}`)
  console.log(`  Errors           : ${errors.length}`)

  if (errors.length > 0) {
    fs.writeFileSync('import_errors.json', JSON.stringify(errors, null, 2))
    console.log('  Error log        : import_errors.json')
  }
}

run().catch(err => {
  console.error('Fatal:', err.message)
  process.exit(1)
})
