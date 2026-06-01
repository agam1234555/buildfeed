import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
async function run() {
  const { data: user } = await supabase.from('users').select('id').ilike('github_username', 'jain-vansh').single();
  const { data: projects } = await supabase.from('projects').select('name, status').eq('user_id', user.id);
  console.log(projects);
}
run();
