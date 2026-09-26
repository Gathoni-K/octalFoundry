import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
  console.log("AUTH USERS:", authUsers?.users.map(u => ({ id: u.id, email: u.email, confirmed: u.email_confirmed_at })).slice(0,5), authError);
  
  const { data: profiles, error: profileError } = await supabase.from('users').select('*').limit(5);
  console.log("PUBLIC USERS:", profiles, profileError);
}
run();
