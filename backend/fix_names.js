import { createClient } from '@supabase/supabase-js'
import { parse } from 'csv-parse/sync'
import fs from 'fs'
import 'dotenv/config'

const s = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
const records = parse(fs.readFileSync('SRM_V4_HIGH.csv'), { columns: true, skip_empty_lines: true, trim: true })

async function run() {
  let count = 0
  for(const r of records) {
    let username = r.github_username
    if (!username && r.github_url) {
      const m = r.github_url.match(/github\.com\/([^/]+)/)
      if (m) username = m[1]
    }
    if (!username && r.github_display_name) username = r.github_display_name
    if (!username) continue
    
    // Some usernames might be trailing slash
    username = username.replace(/\/$/, '')

    const realName = r.name
    if(realName) {
      await s.from('users').update({name: realName}).eq('github_username', username)
      count++
    }
  }
  console.log('Updated names:', count)
}
run()
